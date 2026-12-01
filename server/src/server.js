import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";

const port = Number(process.env.PORT || 3000);

async function bootstrap() {
  try {
    await connectDatabase();

    app.listen(port, () => {
      console.log(`HybridDoc API listening on http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to start HybridDoc API:", error);
    process.exit(1);
  }
}

bootstrap();
