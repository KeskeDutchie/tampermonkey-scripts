// ==UserScript==
// @name         Guild Boss Attendance Assistant
// @namespace    https://lyrania.co.uk
// @version      1.4.5
// @description  try to take over the world!
// @author       KeskeDutchie
// @match        *lyrania.co.uk/app/game
// @match        *dev.lyrania.co.uk/app/game
// @icon         https://www.google.com/s2/favicons?sz=64&domain=lyrania.co.uk
// @updateUrl    https://raw.githubusercontent.com/KeskeDutchie/tampermonkey-scripts/main/Guild%20Boss%20Attendance%20Assistant/main.user.js
// @downloadUrl  https://raw.githubusercontent.com/KeskeDutchie/tampermonkey-scripts/main/Guild%20Boss%20Attendance%20Assistant/main.user.js
// ==/UserScript==

const chatwindow = await waitForElm("#chatwindow");
const chattabs = await waitForElm("#chattabs");
const chatpanes = await waitForElm("#chatpanes");

var attendanceLog;
var countText;

var users = [];
var count = 0;

(function () {
	"use strict";

	initLog();
    initUsers();

	const chatObserver = new MutationObserver(mutations => {
		if (mutations.length >= 10) return; // Either init or really fast spam, so we ignore
		mutations.forEach(mutation => {
			if (!mutation.addedNodes[0]) return;
			const message = mutation.addedNodes[0].getElementsByClassName("guildchatcolor")[0];
			if (message?.lastChild?.lastChild?.textContent?.includes("rolled")) {
				addUser(
					message.querySelectorAll('.chatname')[1].innerText.replace("Mod ", "").replace("Admin ", "").replace("Community ", "").replace("Owner ", "").trim()
				);
			}
		});
	}).observe(chatwindow, {
		childList: true,
	});
})();

function initLog() {
	attendanceLog = document.createElement("section");
	attendanceLog.id = "attendancelog";
	attendanceLog.classList.add("tab-content");
	attendanceLog.style.cssText =
		"position: relative;float: left;height: 100%;width: 100%;overflow: auto;padding-top: 5px;resize: vertical;font-size: 13px;" +
		"background-color: #000;border: 1px solid white;border-radius: 15px 0px 0px 0px;";

	const tabButton = document.createElement("a");
	tabButton.id = "attendancelogtab";
	tabButton.dataset.tab = "#attendancelog";
	tabButton.classList.add("nav-tab");
	tabButton.innerText = "Attendance Log";

	const resetButton = document.createElement("input");
	resetButton.type = "button";
	resetButton.id = "resetbutton";
	resetButton.value = "Copy and Reset Log";
	resetButton.onclick = () => {
		var usersString = "";
		for (var i = 0; i < users.length; i++) usersString += users[i] + ",";
		navigator.clipboard.writeText(usersString);
        setTimeout(() => {
            if (!confirm("Reset Attendance Log?")) return;
            users = [];
            setCount(0);
            while (attendanceLog.children.length > 0) {
                attendanceLog.lastChild.remove();
            }
            localStorage.setItem("Attendance Log", JSON.stringify({ users: [] }));
        }, 1);
	};

	countText = document.createElement("div");
	countText.textContent = "Player Count: 0";
	countText.style.cssText = "white-space: nowrap;";

    const controlsWrapper = document.createElement("div");
    controlsWrapper.style.cssText = "display: flex; align-items: center; gap: 8px; margin-left: auto;";
    controlsWrapper.append(countText);
    controlsWrapper.append(resetButton);

	chatpanes.insertBefore(attendanceLog, null);
	chattabs.children[1].append(tabButton);

    $(".chat-controls-row").css("display", "flex").append(controlsWrapper);
}

function initUsers() {
    var rawLog = localStorage.getItem("Attendance Log");
    if (!rawLog) rawLog = JSON.stringify({ users: [] });
    var savedLog = JSON.parse(rawLog);
    for (var i = 0; i < savedLog.users.length; i++) {
        addUser(savedLog.users[i]);
    }
}

function addUser(user) {
	if (users.includes(user)) return;

	users.push(user);
	const chatObject = document.createElement("div");
	chatObject.classList.add("chatline");
	chatObject.textContent = user;
	attendanceLog.prepend(chatObject);
	setCount(++count);
    localStorage.setItem("Attendance Log", JSON.stringify({ users: users }));
}

function setCount(c) {
	count = c;
	countText.textContent = "Player Count: " + count;
}

function waitForElm(selector) {
    return new Promise(resolve => {
        if (document.querySelector(selector)) {
            return resolve(document.querySelector(selector));
        }

        const observer = new MutationObserver(mutations => {
            if (document.querySelector(selector)) {
                observer.disconnect();
                resolve(document.querySelector(selector));
            }
        });

        // If you get "parameter 1 is not of type 'Node'" error, see https://stackoverflow.com/a/77855838/492336
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    });
}
