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
        videoId: 'jfKfPfyJRdk', // Default: Lofi Girl
        playerVars: { 'playsinline': 1, 'controls': 1 }
      });
    }

     // Extract Video ID from standard, short, or embed YouTube URLs
    function extractVideoID(url) {
      const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
      const match = url.match(regExp);
      if (match && match[1]) return match[1];
      // Allow pasting raw 11-character video IDs directly
      if (url.trim().length === 11) return url.trim();
      return null;
    }

    document.getElementById('loadBtn').addEventListener('click', () => {
      const url = document.getElementById('ytUrlInput').value;
      const videoId = extractVideoID(url);

       if (videoId && player && player.cueVideoById) {
        // cueVideoById loads the thumbnail without auto-playing until Start is clicked
        player.cueVideoById(videoId);
        playerWrapper.classList.remove('hidden-focus');
      } else {
        alert("Please enter a valid YouTube link or 11-character Video ID.");
      }
    });

    function updateDisplay() {
      const mins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
      const secs = (timeLeft % 60).toString().padStart(2, '0');
      document.getElementById('timer').textContent = `${mins}:${secs}`;
    }

     document.getElementById('startBtn').addEventListener('click', () => {
      if (timerInterval) return;

      // Hide video visually and start audio
      playerWrapper.classList.add('hidden-focus');
      if (player && player.playVideo) player.playVideo();
       timerInterval = setInterval(() => {
        if (timeLeft > 0) {
          timeLeft--;
          updateDisplay();
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          if (player && player.pauseVideo) player.pauseVideo();
          // Reveal video again when timer ends
          playerWrapper.classList.remove('hidden-focus');
          alert("Focus session complete!");
        }
      }, 1000);
    });

    document.getElementById('pauseBtn').addEventListener('click', () => {
      clearInterval(timerInterval);
      timerInterval = null;
      if (player && player.pauseVideo) player.pauseVideo();
      // Reveal video when paused so user can scrub or adjust volume
      playerWrapper.classList.remove('hidden-focus');
    });

    document.getElementById('resetBtn').addEventListener('click', () => {
      clearInterval(timerInterval);
      timerInterval = null;
      timeLeft = 25 * 60;
      updateDisplay();
      if (player && player.stopVideo) player.stopVideo();
      playerWrapper.classList.remove('hidden-focus');
    });
