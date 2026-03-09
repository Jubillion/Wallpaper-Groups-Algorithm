import { groupSVG } from "./src/main.js";

window.processFile = async () => {
	let file = document.getElementById("fileInput").files[0],
		output = document.getElementById("output");
	if (file && file.name.endsWith(".svg")) {
		output.innerHTML = '<div class="loader"></div>';
		let text = await file.text(),
			group = groupSVG(text);
		output.innerText = group;
	}
	document.getElementById("fileInput").value = "";
};
