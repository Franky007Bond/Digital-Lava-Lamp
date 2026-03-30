from app import app


def test_index_page_loads():
    app.config["TESTING"] = True
    client = app.test_client()

    response = client.get("/")

    assert response.status_code == 200

    html = response.get_data(as_text=True)

    assert "Digital Lava Lamp" in html
    assert 'id="lavaCanvas"' in html
    assert 'id="blobCount"' in html
    assert 'id="speed"' in html
    assert 'id="theme"' in html
    assert 'id="motionPreset"' in html
    assert "window.APP_CONFIG" in html
