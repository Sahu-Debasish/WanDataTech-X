from flask import Flask, request, jsonify, render_template
import re
import json
from collections import Counter

app = Flask(__name__)

# ─── ATS Keyword Extraction Engine ───────────────────────────────────────────

STOP_WORDS = set([
    "a","an","the","and","or","but","in","on","at","to","for","of","with",
    "by","from","is","are","was","were","be","been","being","have","has","had",
    "do","does","did","will","would","could","should","may","might","shall",
    "can","need","must","this","that","these","those","it","its","we","you",
    "they","he","she","our","your","their","his","her","my","i","us","them",
    "who","what","when","where","how","why","which","as","if","so","than",
    "then","each","both","all","any","some","no","not","only","also","well",
    "just","more","most","other","such","same","new","good","best","into",
    "up","out","about","over","after","before","while","during","through",
    "between","across","within","without","under","above","below","around",
    "via","per","etc","eg","ie","e.g","i.e","very","highly","strong","work",
    "working","include","including","ability","experience","knowledge","skills",
    "skill","using","use","used","related","relevant","various","different",
    "required","requirements","preferred","plus","like","help","make","get",
    "ensure","maintain","create","develop","support","provide","manage","build"
])

TECH_CATEGORIES = {
    "Programming Languages": [
        "python","java","javascript","typescript","c++","c#","golang","go","rust",
        "ruby","php","swift","kotlin","scala","r","matlab","perl","bash","shell",
        "powershell","html","css","sql","nosql","graphql"
    ],
    "Frameworks & Libraries": [
        "react","angular","vue","django","flask","fastapi","spring","springboot",
        "nodejs","express","nextjs","nuxtjs","tensorflow","pytorch","keras","pandas",
        "numpy","scikit-learn","sklearn","opencv","spark","hadoop","kafka","redux",
        "jquery","bootstrap","tailwind","laravel","rails","dotnet",".net"
    ],
    "Cloud & DevOps": [
        "aws","azure","gcp","google cloud","docker","kubernetes","k8s","terraform",
        "jenkins","github actions","gitlab","ci/cd","devops","ansible","puppet",
        "chef","prometheus","grafana","elk","elasticsearch","logstash","kibana",
        "heroku","vercel","netlify","cloudflare","nginx","apache","linux","unix"
    ],
    "Databases": [
        "mysql","postgresql","postgres","mongodb","redis","dynamodb","cassandra",
        "oracle","sqlite","mssql","sql server","firebase","supabase","neo4j",
        "elasticsearch","bigquery","snowflake","databricks"
    ],
    "Data & AI": [
        "machine learning","deep learning","nlp","natural language processing",
        "computer vision","data science","data engineering","data analysis",
        "data visualization","business intelligence","bi","analytics","etl",
        "pipeline","model","neural network","llm","generative ai","ai","ml",
        "tableau","power bi","looker","dbt","airflow","mlflow","mlops"
    ],
    "Soft Skills & Methodologies": [
        "agile","scrum","kanban","jira","confluence","leadership","communication",
        "collaboration","problem solving","critical thinking","project management",
        "product management","stakeholder","cross-functional","mentoring","coaching",
        "teamwork","presentation","documentation","waterfall","lean","six sigma"
    ],
    "Security": [
        "cybersecurity","security","oauth","jwt","ssl","tls","encryption","sso",
        "siem","penetration testing","pen test","compliance","gdpr","hipaa","soc2",
        "iso","vulnerability","firewall","vpn","zero trust","devsecops"
    ]
}

REVERSE_CATEGORY = {}
for cat, terms in TECH_CATEGORIES.items():
    for term in terms:
        REVERSE_CATEGORY[term.lower()] = cat

def extract_phrases(text):
    """Extract meaningful multi-word phrases from text."""
    text = text.lower()
    phrases = []
    
    # Multi-word technical terms to look for
    multi_word = [
        "machine learning", "deep learning", "natural language processing",
        "computer vision", "data science", "data engineering", "data analysis",
        "data visualization", "business intelligence", "project management",
        "product management", "problem solving", "critical thinking",
        "cross-functional", "full stack", "front end", "back end", "frontend",
        "backend", "ci/cd", "continuous integration", "continuous deployment",
        "test driven", "behavior driven", "object oriented", "software development",
        "software engineering", "cloud computing", "micro services", "microservices",
        "rest api", "restful api", "api design", "system design", "high availability",
        "fault tolerant", "distributed systems", "real time", "real-time",
        "version control", "source control", "code review", "peer review",
        "generative ai", "large language model", "llm", "prompt engineering",
        "power bi", "sql server", "google cloud", "github actions", "zero trust"
    ]
    
    for phrase in multi_word:
        if phrase in text:
            phrases.append(phrase)
    
    return phrases

def score_keyword(word, job_description, job_title):
    """Score a keyword based on frequency and context."""
    jd_lower = job_description.lower()
    jt_lower = job_title.lower()
    
    # Count occurrences in job description
    count = len(re.findall(r'\b' + re.escape(word) + r'\b', jd_lower))
    
    # Bonus if in job title
    title_bonus = 2 if word in jt_lower else 0
    
    # Bonus if it's a known technical term
    tech_bonus = 1.5 if word.lower() in REVERSE_CATEGORY else 1
    
    score = (count * tech_bonus) + title_bonus
    return score, count

def extract_keywords(job_title, job_description):
    """Main keyword extraction function."""
    combined_text = f"{job_title} {job_description}"
    text_lower = combined_text.lower()
    
    results = {}
    
    # 1. Extract multi-word phrases first
    phrases = extract_phrases(combined_text)
    for phrase in phrases:
        score, count = score_keyword(phrase, job_description, job_title)
        if score > 0:
            category = REVERSE_CATEGORY.get(phrase.lower(), "Key Skills")
            if phrase not in results:
                results[phrase] = {
                    "keyword": phrase.title() if len(phrase.split()) == 1 else phrase,
                    "category": category,
                    "frequency": count,
                    "score": score,
                    "priority": "high" if score >= 2 else "medium"
                }
    
    # 2. Extract individual technical keywords
    for cat, terms in TECH_CATEGORIES.items():
        for term in terms:
            if re.search(r'\b' + re.escape(term) + r'\b', text_lower):
                # Skip if already captured in a phrase
                already_captured = any(term in r["keyword"].lower() for r in results.values() 
                                      if len(r["keyword"].split()) > 1)
                
                score, count = score_keyword(term, job_description, job_title)
                if score > 0 and term not in [r["keyword"].lower() for r in results.values()]:
                    results[term] = {
                        "keyword": term.upper() if len(term) <= 3 and term.isalpha() else term.title(),
                        "category": cat,
                        "frequency": count,
                        "score": score,
                        "priority": "high" if score >= 2 else "medium" if score >= 1.2 else "low"
                    }
    
    # 3. Extract domain-specific single words from job description
    words = re.findall(r'\b[a-zA-Z][a-zA-Z0-9+#.-]{2,}\b', combined_text)
    word_freq = Counter(w.lower() for w in words if w.lower() not in STOP_WORDS and len(w) > 3)
    
    for word, freq in word_freq.most_common(30):
        if word not in results and freq >= 2:
            score = freq
            results[word] = {
                "keyword": word.title(),
                "category": "Domain Skills",
                "frequency": freq,
                "score": score,
                "priority": "medium" if freq >= 3 else "low"
            }
    
    # Sort by score descending
    sorted_results = sorted(results.values(), key=lambda x: x["score"], reverse=True)
    
    # Group by category
    categorized = {}
    for item in sorted_results[:40]:  # Top 40 keywords
        cat = item["category"]
        if cat not in categorized:
            categorized[cat] = []
        categorized[cat].append(item)
    
    # Calculate ATS improvement score
    total_keywords = len(sorted_results)
    high_priority = sum(1 for r in sorted_results if r["priority"] == "high")
    ats_boost = min(95, 40 + (high_priority * 5) + (total_keywords * 1.5))
    
    return {
        "keywords": sorted_results[:40],
        "categorized": categorized,
        "stats": {
            "total": total_keywords,
            "high_priority": high_priority,
            "medium_priority": sum(1 for r in sorted_results if r["priority"] == "medium"),
            "low_priority": sum(1 for r in sorted_results if r["priority"] == "low"),
            "ats_score_boost": round(ats_boost)
        }
    }

# ─── Routes ──────────────────────────────────────────────────────────────────

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json()
    job_title = data.get("job_title", "").strip()
    job_description = data.get("job_description", "").strip()
    
    if not job_title or not job_description:
        return jsonify({"error": "Please provide both job title and description."}), 400
    
    if len(job_description) < 50:
        return jsonify({"error": "Job description is too short. Please provide a detailed description."}), 400
    
    result = extract_keywords(job_title, job_description)
    return jsonify(result)

if __name__ == "__main__":
    app.run(debug=True, port=5000)
