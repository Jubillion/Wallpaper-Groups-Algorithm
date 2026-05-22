// Must be run with Node.js
// cwd = /tests

import { chromium } from "playwright";

const NUMBER_OF_TESTS = 3,
	NUMBER_OF_REPETITIONS = 10,
	MAX_CONCURRENT = 3,
	CURVES_PER_SPLINE = 10,
	SPLINES_INCREMENT = 3;

const GROUPS = [
		"p1",
		"pm",
		"pg",
		"pmm",
		"pmg",
		"pgg",
		"cm",
		"cmm",
		"p2",
		"p3",
		"p3m1",
		"p31m",
		"p4",
		"p4m",
		"p4g",
		"p6",
		"p6m",
	],
	browser = await chromium.launch();

let pages = Array(MAX_CONCURRENT)
		.fill()
		.map(() => browser.newPage()),
	promises = [];

async function createWallpaper(page, group, testNumber, repetitionNumber) {
	if (page instanceof Promise) page = await page;
	await page.goto("https://eschersket.ch/");
	await page.waitForLoadState("load");
	await page.getByText(group, { exact: true }).click({ force: true });
	await page.locator("#helppanel").evaluate((el) => el.remove());
	await page
		.locator("div.button:has(.icon-bin)")
		.click({ force: true, clickCount: 2 });

	for (let i = 0; i < testNumber * SPLINES_INCREMENT; i++) {
		await page.locator("div.button:has(.icon-pen)").click({ force: true });
		await toggleUI(page);
		for (let i = 0; i < CURVES_PER_SPLINE + 1; i++) {
			await page.mouse.move(
				500 * (Math.random() + 1),
				500 * (Math.random() + 1),
			);
			await page.mouse.down();
			await page.mouse.move(
				500 * (Math.random() + 1),
				500 * (Math.random() + 1),
			);
			await page.mouse.up();
		}
		await toggleUI(page);
	}

	let download = page.waitForEvent("download");
	await page.getByText("SVG", { exact: true }).click({ force: true });
	download = await download;
	await download.saveAs(
		`./wallpapers/${group}-${testNumber} (${repetitionNumber}).svg`,
	);
}

for (
	let repetitionNumber = 1;
	repetitionNumber <= NUMBER_OF_REPETITIONS;
	repetitionNumber++
) {
	for (let testNumber = 1; testNumber <= NUMBER_OF_TESTS; testNumber++) {
		for (const group of GROUPS) {
			console.log(
				`Starting ${group}, test ${testNumber}, repetition ${repetitionNumber}`,
			);
			promises.push(
				createWallpaper(
					pages[promises.length],
					group,
					testNumber,
					repetitionNumber,
				),
			);
			if (promises.length >= MAX_CONCURRENT) {
				await Promise.all(promises);
				promises = [];
			}
		}
	}
}
if (promises) await Promise.all(promises);
browser.close();

async function toggleUI(page) {
	await page.evaluate(() => {
		const ui = document.getElementById("sketch-UI");
		ui.hidden = !ui.hidden;
		return ui.hidden;
	});
}

async function sleep(ms) {
	await new Promise((resolve) => setTimeout(resolve, ms));
}
