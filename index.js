import express from "express";
import dotenv from "dotenv";
import path from "path";
import mongoose from "mongoose";
import { nanoid } from "nanoid";
import URL from "./models/urlModel.js";
import { validateUrl } from "./utils/helper.js";

const __dirname = path.resolve();

dotenv.config();

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname + "/public"));

mongoose.connect(process.env.MONGO_DB_URI, (err) => {
  if (err) {
    throw err;
    console.log(err)
  }
  console.log("Database connected successfully");
});

// Middleware to validate url

app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");

});

app.post("/link", async (req, res) => {

  res.set({
    "Content-Type": "application/json"
  });


  try {
    const { url } = req.body;
    const result = await validateUrl(url)
    if (result.valid === false) {
      return res.status(400).json({ message: result.message || "Something went wrong" })
    }
    const normalizedUrl = result.normalizedUrl;
    const existingURL = await URL.findOne({ url: normalizedUrl });

    if (existingURL) {
      const domain = process.env.PRODUCTION_URL || "http://localhost:8000/";
      return res.json({ message: `${domain}${existingURL.id}`, type: "success" });
    }

    let newURL;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        newURL = await URL.create({
          url: normalizedUrl,
          id: nanoid(7),
        });
        break;
      } catch (err) {
        if (err.code !== 11000) {
          throw err;
        }

        const duplicateURL = await URL.findOne({ url: normalizedUrl });
        if (duplicateURL) {
          newURL = duplicateURL;
          break;
        }
      }
    }

    if (!newURL) {
      throw new Error("Could not generate a unique short id");
    }

    const domain = process.env.PRODUCTION_URL || "http://localhost:8000/";
    return res.json({ message: `${domain}${newURL.id}`, type: "success" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "An error was encountered! Please try again.",
      type: "failure",
    });
  }
});

app.get("/:id", async (req, res) => {
  const id = req.params.id;

  const originalLink = await URL.findOne({ id });

  if (!originalLink) {
    return res.sendFile(__dirname + "/public/404.html");
  }
  res.redirect(originalLink.url);
});

app.listen(8000, () => {
  console.log("App listening on port 8000");
});
