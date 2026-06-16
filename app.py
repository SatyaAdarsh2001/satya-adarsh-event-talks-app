from flask import Flask, jsonify, render_template, request
import feedparser
from bs4 import BeautifulSoup
import requests
import re

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_entry_summary(summary_html, entry_date_str):
    """
    Parses the summary HTML from a feed entry.
    Groups elements following an <h3> tag under that category.
    """
    soup = BeautifulSoup(summary_html, 'html.parser')
    updates = []
    
    current_category = "Update"
    current_content_blocks = []
    
    # Iterate through all top-level elements in the HTML body
    for element in soup.contents:
        if element.name:
            if element.name == 'h3':
                # If we have collected blocks for a previous category, save it
                if current_content_blocks:
                    update_html = "".join(str(b) for b in current_content_blocks)
                    update_text = "".join(b.get_text() for b in current_content_blocks).strip()
                    # Clean up double spacing and extra line breaks
                    update_text = re.sub(r'\s+', ' ', update_text)
                    updates.append({
                        "id": f"{entry_date_str}_{len(updates)}",
                        "category": current_category,
                        "description": update_text,
                        "html_content": update_html
                    })
                    current_content_blocks = []
                
                current_category = element.get_text().strip()
            else:
                current_content_blocks.append(element)
                
    # Save the final block
    if current_content_blocks:
        update_html = "".join(str(b) for b in current_content_blocks)
        update_text = "".join(b.get_text() for b in current_content_blocks).strip()
        update_text = re.sub(r'\s+', ' ', update_text)
        updates.append({
            "id": f"{entry_date_str}_{len(updates)}",
            "category": current_category,
            "description": update_text,
            "html_content": update_html
        })
        
    return updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def get_releases():
    try:
        # Use requests to fetch the XML feed (useful for specifying headers or timeouts)
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        
        # Parse XML feed content
        feed = feedparser.parse(response.content)
        
        parsed_entries = []
        for entry in feed.entries:
            title_date = entry.get('title', 'Unknown Date')
            # Create a URL-safe or selector-safe ID based on the date
            date_id = re.sub(r'[^a-zA-Z0-9]', '_', title_date)
            
            link = entry.get('link', '')
            updated = entry.get('updated', '')
            published = entry.get('published', '')
            date_val = updated or published or ''
            
            summary_html = entry.get('summary', '')
            updates = parse_entry_summary(summary_html, date_id)
            
            parsed_entries.append({
                "id": entry.get('id', date_id),
                "title": title_date,
                "date": date_val,
                "link": link,
                "updates": updates
            })
            
        return jsonify({
            "success": True,
            "feed_title": feed.feed.get('title', 'BigQuery Release Notes'),
            "entries": parsed_entries
        })
        
    except Exception as e:
        app.logger.error(f"Error fetching/parsing feed: {str(e)}")
        return jsonify({
            "success": False,
            "error": f"Failed to retrieve release notes: {str(e)}"
        }), 500

if __name__ == '__main__':
    # Run the app locally on port 5000 in debug mode
    app.run(host='127.0.0.1', port=5000, debug=True)
