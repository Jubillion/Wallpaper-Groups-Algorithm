import { readdir, appendFile, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { groupSVG } from "../src/main.js";
import { clearCaches } from "../src/util/memoization.js";
import { SVG } from "../src/util/parse_svg.js";

let classifications = [],
	logPromises = [],
	runtimes = [],
	curveCounts = [],
	errors = [],
	start = 0;

const files = await readdir("./tests/wallpapers/");

const interval = setInterval(checkKillswitch, 1000);

for (let file of files) {
	console.log("Classifying " + file);
	file = await readFile("./tests/wallpapers/" + file, { encoding: "utf-8" });
	start = performance.now();
	try {
		curveCounts.push(new SVG(file).toBeziers().length);
		start = performance.now();
		classifications.push(groupSVG(file));
		errors.push("");
	} catch (e) {
		classifications.push("error");
		errors.push(e.message.replace(/\n/g, " ").replace(/,/g, ";"));
		console.log("Error classifying " + file + ": " + e.message);
	}
	clearCaches();
	runtimes.push(performance.now() - start);
}

classifications = await Promise.all(classifications);

await writeFile(
	"./tests/data.csv",
	"curves,test,group,classification,runtime (ms),error\n",
);

files.forEach((file, i) => {
	logPromises.push(
		appendFile(
			"./tests/data.csv",
			`${curveCounts[i]},${file.split("(")[1].split(")")[0]},${file.split("-")[0]},${classifications[i]},${runtimes[i]},${errors[i]}\n`,
		),
	);
});

await Promise.all(logPromises);

clearInterval(interval);

function checkKillswitch() {
	if (existsSync("./tests/abort")) {
		throw new Error("Killswitch activated. Stopping tests.");
	}
}
