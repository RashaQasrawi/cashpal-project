import fs from "fs";
import os from "os";
import path from "path";

export type Config = {
  dbUrl: string;
  currentUserName?: string;
};

const CONFIG_PATH = path.join(os.homedir(), ".gatorconfig.json");

export function readConfig(): Config {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`${CONFIG_PATH} does not exist`);
  }
  const raw = fs.readFileSync(CONFIG_PATH, "utf-8");
  const json = JSON.parse(raw);
  return {
    dbUrl: json.db_url + "?sslmode=disable",
    currentUserName: json.current_user_name,
  };
}

export function setUser(username: string) {
  const cfg = readConfig();
  cfg.currentUserName = username;
  fs.writeFileSync(
    CONFIG_PATH,
    JSON.stringify({ db_url: cfg.dbUrl.replace("?sslmode=disable", ""), current_user_name: username }, null, 2)
  );
}
