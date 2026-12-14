import { Router } from "express";
import { searchBooks } from "../services/books.js";
import { browseBooks, anilistGenres } from "../services/anilist.js";

const router = Router();

router.get("/genres", (req, res) => {
  res.json(anilistGenres());
});

router.get("/", async (req, res) => {
  const q = String(req.query.q || "").trim().slice(0, 100);
  const category = String(req.query.category || "all");
  const genre = String(req.query.genre || "");
  const page = req.query.page;

  if (q) {
    // Search stays on Open Library, with the 5,000-page cap the guide asks for.
    const pageNum = Math.min(Math.max(parseInt(page, 10) || 1, 1), 5000);
    const term = genre ? `${q} subject:"${genre}"` : q;
    return res.json(await searchBooks(term, pageNum));
  }

  res.json(await browseBooks({ category, genre, page, refresh: req.query.refresh === "1" }));
});

export default router;
