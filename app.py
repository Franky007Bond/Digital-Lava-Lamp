from flask import Flask, render_template


app = Flask(__name__)


@app.route("/")
def index():
    """Render the single-page lava lamp experience."""
    config = {
        "blob_count": 7,
        "speed": 0.85,
        "theme": "classic-amber",
    }
    return render_template("index.html", config=config)


if __name__ == "__main__":
    app.run(debug=True)
