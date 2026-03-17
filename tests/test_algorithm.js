import { readdir, appendFile, readFile } from "node:fs/promises";
import { groupSVG } from "../src/main.js";
import { group } from "node:console";

let classifications = [],
	logPromises = [],
	runtimes = [],
	start = 0;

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
	runtimes.push(performance.now() - start);
}

classifications = await Promise.all(classifications);

await Bun.write("./tests/data.csv", "splines,test,group,classification,runtime\n");

files.forEach((file, i) => {
	logPromises.push(
		appendFile(
			"./tests/data.csv",
			`${file.split("-")[1].split(" ")[0]},${file.split("(")[1].split(")")[0]},${file.split("-")[0]},${classifications[i]},${runtimes[i]}\n`,
		),
	);
});

await Promise.all(logPromises);
