/* for the focus timer */

const submitBtn = document.getElementById("submit-btn");
const taskInput = document.getElementById("task");
const taskData = [];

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
            localStorage.setItem("timerRunning", "false");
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

document.querySelectorAll(".timer button").forEach((button) => {
    button.addEventListener("click", () => {
        const minutes = Number(button.dataset.minutes);
        totalSeconds = minutes * 60;
        remainingSeconds = totalSeconds;
        localStorage.setItem("focusMinutes", String(minutes));
        localStorage.setItem("timerRunning", "true");
        localStorage.setItem("timerEndTime", String(Date.now() + totalSeconds * 1000));
        window.location.href = "index.html";
    });
});

if (startBtn) startBtn.addEventListener("click", startTimer);
if (pauseBtn) pauseBtn.addEventListener("click", pauseTimer);
if (resetBtn) resetBtn.addEventListener("click", resetTimer);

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

/* for the youtube iframe API */

const tag = document.createElement('script');
    tag.src = "https://youtube.com";
    document.head.appendChild(tag);

let player;
    let timeLeft = 25 * 60;
    let timerInterval = null;
    const playerWrapper = document.getElementById('player-wrapper');

    function onYouTubeIframeAPIReady() {
      player = new YT.Player('player', {
        height: '200',
        width: '356',
        videoId: 'jfKfPfyJRdk',
        playerVars: { 'playsinline': 1, 'controls': 1 }
      });
    }

    // Parses video ID, playlist ID, and starting track index from any YouTube URL
    function parseYouTubeUrl(input) {
      try {
        const url = new URL(input);
        const listId = url.searchParams.get('list');
        // Handle playlist index (YouTube URLs are 1-based; IFrame API is 0-based)
        const rawIndex = parseInt(url.searchParams.get('index'), 10);
        const index = !isNaN(rawIndex) && rawIndex > 0 ? rawIndex - 1 : 0;

        let videoId = url.searchParams.get('v');
        if (!videoId && url.hostname === 'youtu.be') {
          videoId = url.pathname.slice(1);
        } else if (!videoId && url.pathname.startsWith('/embed/')) {
          videoId = url.pathname.split('/')[2];
        }
        return { videoId, listId, index };
         } catch (e) {
        return null;
      }
    }
// Load custom video or playlist
    document.getElementById('loadBtn').addEventListener('click', () => {
      const rawUrl = document.getElementById('ytUrl').value.trim();
      const media = parseYouTubeUrl(rawUrl);

      if (!media || !player) {
        alert("Please enter a valid YouTube URL.");
        return;
      }

     if (media.listId && player.cuePlaylist) {
        // Loads full playlist URLs or video links that belong to a playlist
        player.cuePlaylist({
          listType: 'playlist',
          list: media.listId,
          index: media.index
        });
      } else if (media.videoId && player.cueVideoById) {
        player.cueVideoById(media.videoId);
      } else {
        alert("Could not find a valid video or playlist ID in that link.");
      }
    });
    
    function updateDisplay() {
      const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
      const secs = (timeLeft % 60).toString().padStart(2, '0');
      document.getElementById('timer').textContent = `${mins}:${secs}`;
    }

    document.getElementById('startBtn').addEventListener('click', () => {
      if (timerInterval) return;

      playerWrapper.classList.add('hidden-player');
      if (player && player.playVideo) player.playVideo();

      timerInterval = setInterval(() => {
        if (timeLeft > 0) {
          timeLeft--;
          updateDisplay();
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          playerWrapper.classList.remove('hidden-player');
          if (player && player.pauseVideo) player.pauseVideo();
          alert("Focus session complete!");
        }
      }, 1000);
    });

    document.getElementById('pauseBtn').addEventListener('click', () => {
      clearInterval(timerInterval);
      timerInterval = null;
      playerWrapper.classList.remove('hidden-player');
      if (player && player.pauseVideo) player.pauseVideo();
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      clearInterval(timerInterval);
      timerInterval = null;
      timeLeft = 25 * 60;
      updateDisplay();
      playerWrapper.classList.remove('hidden-player');
      if (player && player.stopVideo) player.stopVideo();
    });

    
    




    