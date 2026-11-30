/* for the focus timer */

const submitBtn = document.getElementById("submit-btn");
const taskInput = document.getElementById("task");
const taskData = [];

if (taskInput) {
    taskInput.value = localStorage.getItem("taskDescription") || "";
    taskInput.addEventListener("input", () => {
        localStorage.setItem("taskDescription", taskInput.value);
    });
}

if (submitBtn && taskInput) {
    submitBtn.addEventListener("click", () => {
        if (taskInput.value.trim()) {
            taskData.push(taskInput.value.trim());
            console.log(taskData);
        }
    });
}

let totalSeconds = (Number(localStorage.getItem("focusMinutes")) || 15) * 60;
let remainingSeconds = totalSeconds;
let timerInterval = null;
let player = null;
let playerReady = false;
let pendingMusicAction = null;

const timerDisplay = document.getElementById("timer");
const progressBar = document.getElementById("progress-bar");
const startBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("PauseBtn");
const resetBtn = document.getElementById("resetBtn");
const focusTimeLink = document.querySelector(".time-selection");
const focusDurationOptions = document.getElementById("focus-duration-options");

if (focusTimeLink && focusDurationOptions) {
    focusTimeLink.addEventListener("click", () => {
        focusDurationOptions.hidden = false;
    });
}

function updateDisplay() {
    if (timerDisplay) {
        const minutes = Math.floor(remainingSeconds / 60);
        const seconds = remainingSeconds % 60;
        timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }

    if (progressBar) {
        const percentageElapsed = ((totalSeconds - remainingSeconds) / totalSeconds) * 100;
        progressBar.style.width = `${Math.max(0, Math.min(100, percentageElapsed))}%`;
    }
}

function startTimer() {
    if (timerInterval) return;
    if (remainingSeconds <= 0) remainingSeconds = totalSeconds;

    localStorage.setItem("timerRunning", "true");
    localStorage.setItem("timerEndTime", String(Date.now() + remainingSeconds * 1000));
    updateDisplay();

    timerInterval = setInterval(() => {
        const endTime = Number(localStorage.getItem("timerEndTime"));
        remainingSeconds = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        updateDisplay();

        if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            localStorage.setItem("timerRunning", "false");
            pauseMusic();
            alert("Task Completed!");
        }
    }, 250);
}

function pauseTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    localStorage.setItem("timerRunning", "false");
    localStorage.removeItem("timerEndTime");
}

function resetTimer() {
    pauseTimer();
    remainingSeconds = totalSeconds;
    updateDisplay();
}

function playMusic() {
    if (!playerReady) {
        pendingMusicAction = "play";
        return;
    }
    if (player.playVideo) player.playVideo();
}

function pauseMusic() {
    if (!playerReady) {
        pendingMusicAction = "pause";
        return;
    }
    if (player.pauseVideo) player.pauseVideo();
}

function restartMusic(shouldPlay) {
    if (!playerReady) {
        pendingMusicAction = shouldPlay ? "restart-and-play" : "restart";
        return;
    }
    if (player.pauseVideo) player.pauseVideo();
    if (player.seekTo) player.seekTo(0, true);
    if (shouldPlay && player.playVideo) player.playVideo();
}

document.querySelectorAll(".timer button, #focus-duration-options button").forEach((button) => {
    button.addEventListener("click", () => {
        const minutes = Number(button.dataset.minutes);
        totalSeconds = minutes * 60;
        remainingSeconds = totalSeconds;
        localStorage.setItem("focusMinutes", String(minutes));

        if (focusDurationOptions) {
            pauseTimer();
            startTimer();
            localStorage.setItem("startMusicOnReturn", "true");
            focusDurationOptions.hidden = true;
            if (playerReady) {
                localStorage.removeItem("startMusicOnReturn");
                loadMusic(getSavedMusic(), true);
            }
            return;
        }

        localStorage.setItem("timerRunning", "true");
        localStorage.setItem("timerEndTime", String(Date.now() + totalSeconds * 1000));
        localStorage.setItem("startMusicOnReturn", "true");
        window.location.href = "index.html";
    });
});

if (startBtn) {
    startBtn.addEventListener("click", () => {
        startTimer();
        playMusic();
    });
}
if (pauseBtn) {
    pauseBtn.addEventListener("click", () => {
        pauseTimer();
        pauseMusic();
    });
}
if (resetBtn) {
    resetBtn.addEventListener("click", () => {
        const wasRunning = timerInterval !== null;
        resetTimer();
        restartMusic(wasRunning);
        if (wasRunning) startTimer();
    });
}

const onTimerPage = Boolean(document.querySelector(".timer"));
if (!onTimerPage) {
    const running = localStorage.getItem("timerRunning") === "true";
    const endTime = Number(localStorage.getItem("timerEndTime"));

    if (running && endTime) {
        remainingSeconds = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
        updateDisplay();
        if (remainingSeconds > 0) startTimer();
    } else {
        remainingSeconds = totalSeconds;
        updateDisplay();
    }
} else {
    document.querySelectorAll(".timer button").forEach((button) => {
        button.classList.toggle("active", Number(button.dataset.minutes) === Number(localStorage.getItem("focusMinutes")));
    });
    updateDisplay();
}

/* for the YouTube iframe API */

const defaultVideoId = "jfKfPfyJRdk";
const playerElement = document.getElementById("player");
const loadVideoBtn = document.getElementById("loadBtn");
const youtubeUrlInput = document.getElementById("ytUrlInput");

function parseYouTubeUrl(input) {
    try {
        const url = new URL(input);
        const listId = url.searchParams.get("list");
        const rawIndex = Number.parseInt(url.searchParams.get("index"), 10);
        const index = Number.isInteger(rawIndex) && rawIndex > 0 ? rawIndex - 1 : 0;

        let videoId = url.searchParams.get("v");
        if (!videoId && url.hostname === "youtu.be") {
            videoId = url.pathname.slice(1);
        } else if (!videoId && url.pathname.startsWith("/embed/")) {
            videoId = url.pathname.split("/")[2];
        }

        return videoId || listId ? { videoId, listId, index } : null;
    } catch {
        return null;
    }
}

function saveMusic(media) {
    localStorage.setItem("musicVideoId", media.videoId || "");
    localStorage.setItem("musicPlaylistId", media.listId || "");
    localStorage.setItem("musicPlaylistIndex", String(media.index));
}

function loadMusic(media, autoplay) {
    if (!playerReady) return;

    if (media.listId) {
        const method = autoplay ? player.loadPlaylist : player.cuePlaylist;
        if (method) {
            method.call(player, {
                listType: "playlist",
                list: media.listId,
                index: media.index
            });
        }
    } else if (media.videoId) {
        const method = autoplay ? player.loadVideoById : player.cueVideoById;
        if (method) method.call(player, media.videoId);
    }

    if (autoplay && player.playVideo) player.playVideo();
}

function getSavedMusic() {
    return {
        videoId: localStorage.getItem("musicVideoId") || defaultVideoId,
        listId: localStorage.getItem("musicPlaylistId") || "",
        index: Number(localStorage.getItem("musicPlaylistIndex")) || 0
    };
}

if (loadVideoBtn && youtubeUrlInput) {
    loadVideoBtn.addEventListener("click", () => {
        const media = parseYouTubeUrl(youtubeUrlInput.value.trim());
        if (!media) {
            alert("Please enter a valid YouTube video or playlist URL.");
            return;
        }

        saveMusic(media);
        loadMusic(media, false);
    });
}

if (playerElement) {
    window.onYouTubeIframeAPIReady = () => {
        player = new YT.Player("player", {
            height: "200",
            width: "356",
            videoId: defaultVideoId,
            playerVars: { playsinline: 1, controls: 1 },
            events: {
                onReady: () => {
                    playerReady = true;
                    if (localStorage.getItem("startMusicOnReturn") === "true") {
                        localStorage.removeItem("startMusicOnReturn");
                        loadMusic(getSavedMusic(), true);
                    } else {
                        const savedVideoId = localStorage.getItem("musicVideoId");
                        const savedPlaylistId = localStorage.getItem("musicPlaylistId");
                        if (savedVideoId || savedPlaylistId) {
                            loadMusic(getSavedMusic(), false);
                        }
                    }

                    if (pendingMusicAction) {
                        const action = pendingMusicAction;
                        pendingMusicAction = null;
                        if (action === "play") playMusic();
                        if (action === "pause") pauseMusic();
                        if (action === "restart") restartMusic(false);
                        if (action === "restart-and-play") restartMusic(true);
                    }
                }
            }
        });
    };

    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
}
    