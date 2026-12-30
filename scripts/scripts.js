/* for the focus timer */

const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task");
const taskList = document.getElementById("task-list");
const clearCompletedTasksButton = document.getElementById("clear-completed-tasks");
const savedFocusTasks = localStorage.getItem("focusTasks");
const legacyTask = localStorage.getItem("taskDescription")?.trim();
let focusTasks = savedFocusTasks
    ? JSON.parse(savedFocusTasks)
    : legacyTask
        ? [legacyTask]
        : [];

if (
    !Array.isArray(focusTasks) ||
    !focusTasks.every((task) =>
        typeof task === "string" ||
        (task && typeof task.text === "string" && typeof task.completed === "boolean")
    )
) {
    throw new Error("Saved focus checklist is invalid.");
}

focusTasks = focusTasks.map((task) =>
    typeof task === "string" ? { text: task, completed: false } : task
);
localStorage.setItem("focusTasks", JSON.stringify(focusTasks));
localStorage.removeItem("taskDescription");

function renderFocusTasks() {
    if (!taskList) return;
    taskList.replaceChildren();

    focusTasks.forEach((task) => {
        const item = document.createElement("li");
        const label = document.createElement("label");
        const checkbox = document.createElement("input");
        const text = document.createElement("span");

        checkbox.type = "checkbox";
        checkbox.checked = task.completed;
        text.textContent = task.text;
        text.classList.toggle("completed", task.completed);
        checkbox.addEventListener("change", () => {
            task.completed = checkbox.checked;
            text.classList.toggle("completed", task.completed);
            localStorage.setItem("focusTasks", JSON.stringify(focusTasks));
            if (clearCompletedTasksButton) {
                clearCompletedTasksButton.disabled = !focusTasks.some((task) => task.completed);
            }
        });

        label.append(checkbox, text);
        item.append(label);
        taskList.append(item);
    });

    if (clearCompletedTasksButton) {
        clearCompletedTasksButton.disabled = !focusTasks.some((task) => task.completed);
    }
}

if (taskForm && taskInput) {
    taskForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const task = taskInput.value.trim();
        if (!task) return;

        focusTasks.push({ text: task, completed: false });
        localStorage.setItem("focusTasks", JSON.stringify(focusTasks));
        renderFocusTasks();
        taskInput.value = "";
        taskInput.focus();
    });
}

if (clearCompletedTasksButton) {
    clearCompletedTasksButton.addEventListener("click", () => {
        focusTasks = focusTasks.filter((task) => !task.completed);
        localStorage.setItem("focusTasks", JSON.stringify(focusTasks));
        renderFocusTasks();
    });
}

renderFocusTasks();

/* for the timer */

let breakSeconds = (Number(localStorage.getItem("breakMinutes")) || 5) * 60;
let timerPhase = localStorage.getItem("timerPhase") || "focus";
const selectedFocusMinutes = () => Number(localStorage.getItem("focusMinutes")) || 15;
const getBreakSeconds = (phase) => {
    if (phase === "final-break" && selectedFocusMinutes() === 30) return 10 * 60;
    if (phase === "final-break" && selectedFocusMinutes() === 45) return 15 * 60;
    return breakSeconds;
};
let totalSeconds = ["break", "intermediate-break", "final-break"].includes(timerPhase)
    ? getBreakSeconds(timerPhase)
    : timerPhase === "focus-after-break"
        ? (selectedFocusMinutes() - 15) * 60
        : selectedFocusMinutes() * 60;
let remainingSeconds = totalSeconds;
let timerInterval = null;
let player = null;
let playerReady = false;
let pendingMusicAction = null;
let pendingMusicLoadAutoplay = false;
let pendingPlaylistPlayback = false;
let playlistNeedsPlaybackLoad = Boolean(sessionStorage.getItem("musicPlaylistId"));

const timerDisplay = document.getElementById("timer");
const progressBar = document.getElementById("progress-bar");
const startBtn = document.getElementById("playBtn");
const pauseBtn = document.getElementById("PauseBtn");
const resetBtn = document.getElementById("resetBtn");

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
            if (timerPhase === "intermediate-break") {
                resumeFocusAfterBreak();
                return;
            }

            if (
                (timerPhase === "focus" && [5, 10, 15, 30, 45].includes(selectedFocusMinutes())) ||
                timerPhase === "focus-after-break"
            ) {
                pauseTimer();
                pauseMusic();
                alert("You Did It! Now for a well deserved break");
                switchToBreak("final-break");
                return;
            }

            localStorage.setItem("timerRunning", "false");
            pauseMusic();
            alert("Task Completed!");
        }
    }, 250);
}

function switchToBreak(phase) {
    timerPhase = phase;
    localStorage.setItem("timerPhase", timerPhase);
    totalSeconds = getBreakSeconds(phase);
    remainingSeconds = totalSeconds;
    updateDisplay();
    startTimer();
    playMusic();
}

function resumeFocusAfterBreak() {
    timerPhase = "focus-after-break";
    localStorage.setItem("timerPhase", timerPhase);
    totalSeconds = (selectedFocusMinutes() - 15) * 60;
    remainingSeconds = totalSeconds;
    updateDisplay();
    startTimer();
    playMusic();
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
    if (sessionStorage.getItem("musicPlaylistId")) {
        if (playlistNeedsPlaybackLoad) {
            playlistNeedsPlaybackLoad = false;
            loadMusic(getSavedMusic(), true);
            return;
        }
        if (player.setShuffle) player.setShuffle(false);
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

function updateFocusButtonStates(minutes = Number(localStorage.getItem("focusMinutes")) || 15) {
    document.querySelectorAll(".timer button, .focus-time-options button").forEach((button) => {
        button.classList.toggle("active", Number(button.dataset.minutes) === minutes);
    });
}

const focusTimeOptions = document.getElementById("focus-time-options");
const focusTimeToggle = document.getElementById("focus-time-toggle");
const musicOptions = document.getElementById("music-options");
const musicToggle = document.getElementById("music-time-toggle");

if (focusTimeToggle && focusTimeOptions) {
    focusTimeToggle.addEventListener("click", () => {
        focusTimeOptions.hidden = !focusTimeOptions.hidden;
        focusTimeToggle.setAttribute("aria-expanded", String(!focusTimeOptions.hidden));
    });
}

if (musicToggle && musicOptions) {
    musicToggle.addEventListener("click", () => {
        musicOptions.hidden = !musicOptions.hidden;
        musicToggle.setAttribute("aria-expanded", String(!musicOptions.hidden));
    });

    musicOptions.querySelectorAll("button").forEach((button) => {
        button.addEventListener("click", () => {
            const media = parseYouTubeUrl(button.value);
            if (!media) {
                alert("This music option has an invalid YouTube URL.");
                return;
            }

            saveMusic(media);
            loadMusic(media, true);
            musicOptions.hidden = true;
            musicToggle.setAttribute("aria-expanded", "false");
        });
    });
}

document.querySelectorAll(".timer button, .focus-time-options button").forEach((button) => {
    button.addEventListener("click", () => {
        const minutes = Number(button.dataset.minutes);
        totalSeconds = minutes * 60;
        remainingSeconds = totalSeconds;
        timerPhase = "focus";
        localStorage.setItem("focusMinutes", String(minutes));
        localStorage.setItem("timerPhase", timerPhase);
        updateFocusButtonStates(minutes);

        pauseTimer();
        localStorage.removeItem("startMusicOnReturn");

        if (focusTimeOptions) {
            updateDisplay();
            focusTimeOptions.hidden = true;
            focusTimeToggle.setAttribute("aria-expanded", "false");
            return;
        }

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

const onTimerPage = Boolean(document.getElementById("timer_container"));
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
    updateDisplay();
}
updateFocusButtonStates();

/* for the YouTube iframe API */

const defaultVideoId = "jfKfPfyJRdk";
const playerElement = document.getElementById("player");
const loadVideoBtn = document.getElementById("loadBtn");
const youtubeUrlInput = document.getElementById("ytUrlInput");
localStorage.removeItem("musicVideoId");
localStorage.removeItem("musicPlaylistId");
localStorage.removeItem("musicPlaylistIndex");

if (youtubeUrlInput) youtubeUrlInput.value = "";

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
    sessionStorage.setItem("musicVideoId", media.videoId || "");
    sessionStorage.setItem("musicPlaylistId", media.listId || "");
    sessionStorage.setItem("musicPlaylistIndex", String(media.index));
    playlistNeedsPlaybackLoad = Boolean(media.listId);
}

function loadMusic(media, autoplay) {
    if (!playerReady) {
        pendingMusicLoadAutoplay = autoplay;
        return;
    }

    if (media.listId) {
        pendingPlaylistPlayback = autoplay;
        const method = player.cuePlaylist;
        if (method) {
            method.call(player, {
                listType: "playlist",
                list: media.listId,
                index: media.index
            });
        }
    } else if (media.videoId) {
        pendingPlaylistPlayback = false;
        const method = autoplay ? player.loadVideoById : player.cueVideoById;
        if (method) method.call(player, media.videoId);
    }

    if (!media.listId && autoplay && player.playVideo) player.playVideo();
}

function getSavedMusic() {
    return {
        videoId: sessionStorage.getItem("musicVideoId") || defaultVideoId,
        listId: sessionStorage.getItem("musicPlaylistId") || "",
        index: Number(sessionStorage.getItem("musicPlaylistIndex")) || 0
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
                    localStorage.removeItem("startMusicOnReturn");
                    const savedVideoId = sessionStorage.getItem("musicVideoId");
                    const savedPlaylistId = sessionStorage.getItem("musicPlaylistId");
                    if (savedVideoId || savedPlaylistId) {
                        loadMusic(getSavedMusic(), pendingMusicLoadAutoplay);
                        pendingMusicLoadAutoplay = false;
                    }

                    if (pendingMusicAction) {
                        const action = pendingMusicAction;
                        pendingMusicAction = null;
                        if (action === "play") playMusic();
                        if (action === "pause") pauseMusic();
                        if (action === "restart") restartMusic(false);
                        if (action === "restart-and-play") restartMusic(true);
                    }
                },
                onStateChange: (event) => {
                    if (
                        sessionStorage.getItem("musicPlaylistId") &&
                        (event.data === YT.PlayerState.CUED || event.data === YT.PlayerState.PLAYING) &&
                        player.setShuffle
                    ) {
                        player.setShuffle(false);
                    }
                    if (event.data === YT.PlayerState.CUED && pendingPlaylistPlayback) {
                        pendingPlaylistPlayback = false;
                        if (player.playVideo) player.playVideo();
                    }
                }
            }
        });
    };

    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
}
    