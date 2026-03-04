import { Express } from "express";
import { Server } from "http";

import { registerChannelsRoutes } from "./channels";
import { registerCategoriesRoutes } from "./categories";
import { registerExpensesRoutes } from "./expenses";
import { registerTripsRoutes } from "./trips";
import { register } from "module";
import { registerSalesRoutes } from "./sales";
import { registerProductRoutes } from "./products";
import { registerSuppliersRoutes } from "./suppliers";
import { registerCurrencyRatesRoutes } from "./currencyRates";
import { registerCustomersRoutes } from "./customers";
import { registerImagesRoutes } from "./images";


export async function registerRoutes(
  _server: Server,
  app: Express
) {
  registerChannelsRoutes(app);
  registerCategoriesRoutes(app);
  registerExpensesRoutes(app);
  registerTripsRoutes(app);
  registerProductRoutes(app);
  registerSalesRoutes(app);
  registerSuppliersRoutes(app);
  registerCurrencyRatesRoutes(app);
  registerCustomersRoutes(app);
  registerImagesRoutes(app);
}
