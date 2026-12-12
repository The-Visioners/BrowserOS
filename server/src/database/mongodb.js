import mongoose from "mongoose";
import {MONGO_URI} from "../config/env.config.js";

export const connectDB = async () => {
  try{
    const conn = await mongoose.connect(MONGO_URI);
    await mongoose.syncIndexes();
    console.log(`MongoDB connected: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    console.error(`Database connection: ${err}`);
    process.exit(1);
  }
}

export const disconnectDB = async (conn) => {
  try{
    await conn.connection.close();
    console.log(`MongoDB connection closed: ${conn.connection.host}:${conn.connection.port}/${conn.connection.name}`);
  } catch(err){
    console.error(`Database disconnection: ${err}`);
    process.exit(1);
  }
}