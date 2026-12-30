// The file Home Assistant loads. Each card registers itself when it is imported here.
import { loadFont } from "./font";
import "./now-playing-card";
import "./stats-card";

loadFont();
console.info(`ZETA cards ${__VERSION__}`);
