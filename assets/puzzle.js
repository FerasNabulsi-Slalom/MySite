(function () {
  "use strict";

  var GRID = 4;
  var TILE_COUNT = GRID * GRID;
  var BLANK = TILE_COUNT - 1;
  var TIME_LIMIT = 120;
  var IMAGE_URL = "assets/img/puzzle-photo.jpg";
  var COMMENT_LIMIT = 200;
  var RATINGS_KEY = "iamPuzzled.ratings";
  var COMMENTS_KEY = "iamPuzzled.comments";

  var board = document.getElementById("puzzleBoard");
  var timerDisplay = document.getElementById("timerDisplay");
  var restartBtn = document.getElementById("restartBtn");
  var messageEl = document.getElementById("puzzleMessage");
  var starButtons = Array.prototype.slice.call(document.querySelectorAll(".star"));
  var ratingSummary = document.getElementById("ratingSummary");
  var commentForm = document.getElementById("commentForm");
  var commentInput = document.getElementById("commentInput");
  var charCounter = document.getElementById("charCounter");
  var commentList = document.getElementById("commentList");

  var tiles = [];
  var blankPos = BLANK;
  var timeLeft = TIME_LIMIT;
  var timerId = null;
  var gameOver = false;
  var currentRating = 0;

  function solvedOrder() {
    var order = [];
    for (var i = 0; i < TILE_COUNT; i++) order.push(i);
    return order;
  }

  function isSolved(arr) {
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] !== i) return false;
    }
    return true;
  }

  function neighbors(pos) {
    var row = Math.floor(pos / GRID);
    var col = pos % GRID;
    var result = [];
    if (row > 0) result.push(pos - GRID);
    if (row < GRID - 1) result.push(pos + GRID);
    if (col > 0) result.push(pos - 1);
    if (col < GRID - 1) result.push(pos + 1);
    return result;
  }

  function shuffle() {
    tiles = solvedOrder();
    blankPos = BLANK;
    var lastPos = -1;
    var moves = 300;
    for (var i = 0; i < moves; i++) {
      var options = neighbors(blankPos).filter(function (p) {
        return p !== lastPos;
      });
      var next = options[Math.floor(Math.random() * options.length)];
      tiles[blankPos] = tiles[next];
      tiles[next] = BLANK;
      lastPos = blankPos;
      blankPos = next;
    }
  }

  function backgroundPositionFor(pieceId) {
    var row = Math.floor(pieceId / GRID);
    var col = pieceId % GRID;
    var x = (col / (GRID - 1)) * 100;
    var y = (row / (GRID - 1)) * 100;
    return x + "% " + y + "%";
  }

  function render() {
    board.innerHTML = "";
    for (var pos = 0; pos < TILE_COUNT; pos++) {
      var pieceId = tiles[pos];
      var tile = document.createElement("button");
      tile.type = "button";
      tile.className = "puzzle-tile";
      tile.dataset.pos = String(pos);

      if (pieceId === BLANK) {
        tile.classList.add("blank");
        tile.setAttribute("aria-hidden", "true");
        tile.tabIndex = -1;
      } else {
        tile.style.backgroundImage = "url('" + IMAGE_URL + "')";
        tile.style.backgroundPosition = backgroundPositionFor(pieceId);
        tile.setAttribute("aria-label", "Puzzle tile");
        tile.addEventListener("click", onTileClick);
      }
      board.appendChild(tile);
    }
  }

  function onTileClick(e) {
    if (gameOver) return;
    var pos = Number(e.currentTarget.dataset.pos);
    var validMoves = neighbors(blankPos);
    if (validMoves.indexOf(pos) === -1) return;

    tiles[blankPos] = tiles[pos];
    tiles[pos] = BLANK;
    blankPos = pos;
    render();

    if (isSolved(tiles)) {
      handleWin();
    }
  }

  function formatTime(seconds) {
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function tick() {
    timeLeft -= 1;
    timerDisplay.textContent = formatTime(Math.max(timeLeft, 0));
    if (timeLeft <= 20) {
      timerDisplay.classList.add("low-time");
    }
    if (timeLeft <= 0) {
      handleTimeout();
    }
  }

  function startTimer() {
    clearInterval(timerId);
    timeLeft = TIME_LIMIT;
    timerDisplay.textContent = formatTime(timeLeft);
    timerDisplay.classList.remove("low-time");
    timerId = setInterval(tick, 1000);
  }

  function stopTimer() {
    clearInterval(timerId);
    timerId = null;
  }

  function setMessage(text, cls) {
    messageEl.textContent = text;
    messageEl.className = "puzzle-message" + (cls ? " " + cls : "");
  }

  function handleWin() {
    gameOver = true;
    stopTimer();
    board.classList.add("locked");
    var elapsed = TIME_LIMIT - Math.max(timeLeft, 0);
    setMessage("Solved in " + formatTime(elapsed) + "! Nice work.", "win");
  }

  function handleTimeout() {
    gameOver = true;
    stopTimer();
    board.classList.add("locked");
    timerDisplay.textContent = "0:00";
    setMessage("Time's up! Try again.", "lose");
  }

  function newGame() {
    gameOver = false;
    board.classList.remove("locked");
    setMessage("", "");
    shuffle();
    render();
    startTimer();
  }

  restartBtn.addEventListener("click", newGame);

  // Rating
  function loadRatings() {
    try {
      var raw = localStorage.getItem(RATINGS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveRating(value) {
    var ratings = loadRatings();
    ratings.push(value);
    try {
      localStorage.setItem(RATINGS_KEY, JSON.stringify(ratings));
    } catch (e) {
      /* storage unavailable, ignore */
    }
    renderRatingSummary();
  }

  function renderRatingSummary() {
    var ratings = loadRatings();
    if (ratings.length === 0) {
      ratingSummary.textContent = "No ratings yet — be the first!";
      return;
    }
    var avg = ratings.reduce(function (a, b) { return a + b; }, 0) / ratings.length;
    ratingSummary.textContent =
      avg.toFixed(1) + " out of 5 (" + ratings.length + (ratings.length === 1 ? " rating" : " ratings") + ")";
  }

  function setStars(value) {
    currentRating = value;
    starButtons.forEach(function (btn) {
      var v = Number(btn.dataset.value);
      var filled = v <= value;
      btn.classList.toggle("filled", filled);
      btn.setAttribute("aria-checked", filled ? "true" : "false");
    });
  }

  starButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var value = Number(btn.dataset.value);
      setStars(value);
      saveRating(value);
    });
  });

  // Comments
  function loadComments() {
    try {
      var raw = localStorage.getItem(COMMENTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveComments(comments) {
    try {
      localStorage.setItem(COMMENTS_KEY, JSON.stringify(comments));
    } catch (e) {
      /* storage unavailable, ignore */
    }
  }

  function renderComments() {
    var comments = loadComments();
    commentList.innerHTML = "";
    if (comments.length === 0) {
      var empty = document.createElement("li");
      empty.className = "comment-empty";
      empty.textContent = "No comments yet.";
      commentList.appendChild(empty);
      return;
    }
    comments
      .slice()
      .reverse()
      .forEach(function (comment) {
        var li = document.createElement("li");
        li.className = "comment-item";
        var p = document.createElement("p");
        p.textContent = comment.text;
        var time = document.createElement("time");
        time.textContent = new Date(comment.timestamp).toLocaleString();
        li.appendChild(p);
        li.appendChild(time);
        commentList.appendChild(li);
      });
  }

  function updateCharCounter() {
    var remaining = COMMENT_LIMIT - commentInput.value.length;
    charCounter.textContent = remaining + " characters left";
    charCounter.classList.toggle("limit-near", remaining <= 20);
  }

  commentInput.addEventListener("input", updateCharCounter);

  commentForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var text = commentInput.value.trim().slice(0, COMMENT_LIMIT);
    if (!text) return;
    var comments = loadComments();
    comments.push({ text: text, timestamp: Date.now() });
    saveComments(comments);
    renderComments();
    commentForm.reset();
    updateCharCounter();
  });

  // Init
  renderRatingSummary();
  renderComments();
  updateCharCounter();
  newGame();
})();
