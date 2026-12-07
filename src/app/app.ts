import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { createServer } from "http";
import { router as appRouter } from "./routes";
import { errorHandler } from "./core/middleware/errorHandler";
import { notFound } from "./core/middleware/notFound";

const app = express();
const server = createServer(app);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use(appRouter);
app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 5000;
if (process.env.NODE_ENV !== "test") {
  server.listen(port, () => {
    console.log(`SRIMS Express server running on port ${port}`);
  });
}

export default app;
