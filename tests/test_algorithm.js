import { readdir, appendFile, readFile, writeFile } from "node:fs/promises";
import { groupSVG } from "../src/main.js";
import { clearCaches } from "../src/util/memoization.js";

let classifications = [],
	logPromises = [],
	runtimes = [],
	start = 0,
	result = "";

const files = await readdir("./tests/wallpapers/");

for (let file of files) {
	console.log("Classifying " + file);
	file = await readFile("./tests/wallpapers/" + file, { encoding: "utf-8" });
	start = performance.now();
	try {
		classifications.push(groupSVG(file));
	} catch (e) {
		classifications.push("error");
	}
	clearCaches();
	runtimes.push(performance.now() - start);
}

classifications = await Promise.all(classifications);

await writeFile(
	"./tests/data.csv",
	"splines,test,group,classification,runtime\n",
);

files.forEach((file, i) => {
	logPromises.push(
		appendFile(
			"./tests/data.csv",
			`${file.split("-")[1].split(" ")[0]},${file.split("(")[1].split(")")[0]},${file.split("-")[0]},${classifications[i]},${runtimes[i]}\n`,
		),
	);
});

await Promise.all(logPromises);
