import { readdir, appendFile, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { groupSVG } from "../src/main.js";
import { clearCaches } from "../src/util/memoization.js";
import { SVG } from "../src/util/parse_svg.js";

let classifications = [],
	logPromises = [],
	runtimes = [],
	curveCounts = [],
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
	} catch {
		classifications.push("error");
	}
	clearCaches();
	runtimes.push(performance.now() - start);
}

classifications = await Promise.all(classifications);

await writeFile(
	"./tests/data.csv",
	"curves,test,group,classification,runtime (ms)\n",
);

files.forEach((file, i) => {
	logPromises.push(
		appendFile(
			"./tests/data.csv",
			`${curveCounts[i]},${file.split("(")[1].split(")")[0]},${file.split("-")[0]},${classifications[i]},${runtimes[i]}\n`,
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
