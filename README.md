# BigQuery Release Notes Dashboard

A premium, modern web dashboard built with Python Flask and plain vanilla HTML5, CSS3, and JavaScript. The application fetches the official Google Cloud BigQuery Release Notes RSS/Atom feed in real-time, segments compound feed items into single actionable updates, and allows users to draft, preview, and share individual updates on X (formerly Twitter) using a simulated tweet composer and Web Intent.

---

## 🚀 Key Features

*   **Real-time XML Parsing**: Automatically pulls and digests the Google Cloud BigQuery release notes XML feed on startup or refresh.
*   **Update Segmentation**: Google's feed combines multiple updates under a single date. The backend parses and breaks down these groupings into clean, individual cards classified by category (`Feature`, `Change`, `Issue`, `Deprecated`).
*   **Search & Filters**: Find specific releases using the search input bar or isolate cards by clicking on the category filter chips.
*   **Interactive Selection & Tweet Composer**: Clicking on any update card reveals a floating selection bar. Composing a tweet opens an authentic X-like composer modal that:
    *   Pre-populates a tweet draft with the category, date, content description, and anchor link.
    *   Tracks character count limitations in real-time (capping at **280 characters** and treating links as **23 characters** to mimic Twitter's `t.co` shortener).
    *   Controls an SVG radial progress ring that turns amber/red as you approach limits.
    *   Lets you copy the text to your clipboard or open the post directly in a new tab on X.
*   **Elegant Styling & Dark/Light Themes**: Equipped with a premium slate-dark and clean-light mode, glassmorphic cards, smooth page transition animations, and custom scrollbars.
*   **Asynchronous Refresh**: Instantly updates notes via a backend JSON API call with a matching spinner visual effect.

---

## 🛠️ Technology Stack

*   **Backend**: Python, Flask, Feedparser, BeautifulSoup4, Requests
*   **Frontend**: Plain HTML5, Modern CSS3 (CSS Variables, Flexbox, Grid), Vanilla JavaScript (ES6)

---

## 📁 File Structure

```text
bq-releases-notes/
│
├── venv/                       # Python Virtual Environment
├── templates/
│   └── index.html              # Main dashboard frontend template
├── static/
│   ├── css/
│   │   └── style.css           # Custom CSS styling & themes
│   └── js/
│       └── app.js              # Client-side state, filters, and composer logic
│
├── app.py                      # Flask server, feed fetcher, and parser
├── .gitignore                  # Git ignore rules
└── README.md                   # Project documentation
```

---

## 💻 Installation & Getting Started

### Prerequisites
*   Python 3.10 or higher
*   Git

### 1. Clone & Navigate
```bash
git clone https://github.com/SatyaAdarsh2001/satya-adarsh-event-talks-app.git
cd satya-adarsh-event-talks-app
```

### 2. Set Up Virtual Environment
Create and activate a Python virtual environment:

**On Windows:**
```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

**On macOS/Linux:**
```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install Flask requests feedparser beautifulsoup4
```

### 4. Start the Application
Run the Flask server:
```bash
python app.py
```
By default, the server will start in debug mode on **[http://127.0.0.1:5000](http://127.0.0.1:5000)**.

---

## 📝 License
This project is open-source and available under the MIT License.
