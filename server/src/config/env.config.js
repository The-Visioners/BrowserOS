import {config} from "dotenv";

config({
  path: `.env.${process.env.NODE_ENV || 'development'}.local`
})

export const {
  NODE_ENV, 
  MONGO_URI, 
  PORT,
  BACKEND_URL,
  FRONTEND_URL,
  ARCJET_KEY, 
  ARCJET_ENV, 
  JWT_SECRET
} = process.env;