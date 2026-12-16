const ArrivalsAndNews = require("../models/ArrivalsAndNews");

// Sort news rows alphabetically by source (then topic), case-insensitive.
// Empty sources go last. Sr.No is re-numbered.
const sortNewsRows = (rows) => {
  if (!Array.isArray(rows)) return rows;
  return [...rows]
    .sort((a, b) => {
      const sa = (a.source || "").trim();
      const sb = (b.source || "").trim();
      if (!sa && sb) return 1;
      if (sa && !sb) return -1;
      const bySource = sa.localeCompare(sb, undefined, { sensitivity: "base" });
      if (bySource !== 0) return bySource;
      return (a.newsTopic || "")
        .trim()
        .localeCompare((b.newsTopic || "").trim(), undefined, {
          sensitivity: "base",
        });
    })
    .map((row, i) => ({
      newsTopic: row.newsTopic,
      link: row.link,
      source: row.source,
      srNo: i + 1,
    }));
};

// ===============================
// Get All (month-wise pagination + search)
// Each "page" = one calendar month (IST) that has entries.
// Page 1 = latest month, page 2 = the month before it, and so on.
// Inside a month, the newest entry comes first.
// ===============================
const NEWS_TZ = "Asia/Kolkata";
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const monthLabelFromKey = (key) => {
  if (!key) return "No Date";
  const [y, m] = key.split("-").map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
};

exports.getAllArrivalsAndNews = async (req, res, next) => {
  try {
    const { search, startDate, endDate } = req.query;
    const requestedPage = parseInt(req.query.page) || 1;

    const query = {};

    // 🔎 search by heading / news topic
    if (search && search.trim() !== "") {
      query.$or = [
        { heading: { $regex: search.trim(), $options: "i" } },
        { "news.newsTopic": { $regex: search.trim(), $options: "i" } },
      ];
    }

    // date filter
    if (startDate && endDate) {
      query.date = {
        $gte: new Date(startDate),
        $lte: new Date(endDate),
      };
    }

    // 1) Which months have entries? (latest first, "No Date" last)
    const months = await ArrivalsAndNews.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m", date: "$date", timezone: NEWS_TZ },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    const totalPages = months.length;

    if (totalPages === 0) {
      return res.json({
        success: true,
        currentPage: 1,
        totalPages: 0,
        totalRecords: 0,
        count: 0,
        monthLabel: "",
        months: [],
        data: [],
      });
    }

    // 2) Pick the month for the requested page (clamped to a valid page)
    const page = Math.min(Math.max(requestedPage, 1), totalPages);
    const current = months[page - 1];
    const monthKey = current._id; // "2026-12" or null

    // 3) Fetch every entry of that month
    let monthCondition;
    if (monthKey) {
      const [y, m] = monthKey.split("-").map(Number);
      const pad = (n) => String(n).padStart(2, "0");
      const nextY = m === 12 ? y + 1 : y;
      const nextM = m === 12 ? 1 : m + 1;
      monthCondition = {
        date: {
          $gte: new Date(`${y}-${pad(m)}-01T00:00:00+05:30`),
          $lt: new Date(`${nextY}-${pad(nextM)}-01T00:00:00+05:30`),
        },
      };
    } else {
      monthCondition = { date: null }; // entries without a date
    }

    const items = await ArrivalsAndNews.find({ $and: [query, monthCondition] })
      .sort({ date: -1, createdAt: -1 });

    res.json({
      success: true,
      currentPage: page,
      totalPages,
      totalRecords: current.count,
      count: items.length,
      monthLabel: monthLabelFromKey(monthKey),
      months: months.map((mo) => ({
        key: mo._id,
        label: monthLabelFromKey(mo._id),
        count: mo.count,
      })),
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

// ===============================
// Get Single
// ===============================
exports.getArrivalsAndNewsById = async (req, res, next) => {
  try {
    const item = await ArrivalsAndNews.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    res.json({
      success: true,
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

// ===============================
// Create (date + heading + rows)
// ===============================
exports.createArrivalNews = async (req, res) => {
  try {
    const { date, heading, news } = req.body;

    const newEntry = new ArrivalsAndNews({
      date,
      heading,
      news: sortNewsRows(news),
    });

    const saved = await newEntry.save();

    res.status(201).json({
      success: true,
      data: saved,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "Error creating news",
    });
  }
};

// ===============================
// Add Row (Add News Button)
// ===============================
exports.addNewsRow = async (req, res) => {
  try {
    const { id } = req.params;
    const newRow = req.body;

    const updated = await ArrivalsAndNews.findByIdAndUpdate(
      id,
      { $push: { news: newRow } },
      { new: true },
    );

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error adding row",
    });
  }
};

// ===============================
// Update full entry
// ===============================
exports.updateArrivalsAndNews = async (req, res, next) => {
  try {
    const { date, heading, news } = req.body;

    const item = await ArrivalsAndNews.findByIdAndUpdate(
      req.params.id,
      { date, heading, news: sortNewsRows(news) },
      { new: true, runValidators: true },
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    res.json({
      success: true,
      message: "Updated successfully",
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

// ===============================
// Delete
// ===============================
exports.deleteArrivalsAndNews = async (req, res, next) => {
  try {
    const item = await ArrivalsAndNews.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: "Item not found",
      });
    }

    res.json({
      success: true,
      message: "Deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// ===============================
// Statistics
// ===============================
exports.getArrivalsAndNewsStatistics = async (req, res, next) => {
  try {
    const totalItems = await ArrivalsAndNews.countDocuments();

    const totalNewsRows = await ArrivalsAndNews.aggregate([
      { $unwind: "$news" },
      { $count: "totalRows" },
    ]);

    res.json({
      success: true,
      statistics: {
        totalEntries: totalItems,
        totalNewsRows: totalNewsRows[0]?.totalRows || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};
