"""API contract and local safety tests; no network or API charges."""
import os
import tempfile
import unittest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
from backend.main import app, now, connect
from contextlib import closing

class API(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.env=patch.dict(os.environ, {"ASSISTANT_DB":self.tmp.name+"/test.db","ENABLE_LIVE_AI":"false","OPENAI_API_KEY":""})
        self.env.start()
        self.client=TestClient(app)
        self.client.__enter__()
    def tearDown(self):
        self.client.__exit__(None,None,None)
        self.env.stop()
        self.tmp.cleanup()
    def test_tasks_and_usage(self):
        for task in ["assistant","summary","email","report","workflow"]:
            res=self.client.post("/api/generate",json={"task":task,"prompt":"The project launch is Friday. Review outstanding tasks."})
            self.assertEqual(res.status_code,201,res.text)
            self.assertTrue(res.json()["output"])
            self.assertIsNone(res.json()["input_tokens"])
        self.assertEqual(len(self.client.get("/api/history").json()),5)
        self.assertEqual(self.client.get("/api/usage").json()["demo_requests"],5)
        self.assertEqual(self.client.get("/api/usage").json()["output_tokens"],0)
    def test_input_validation(self):
        for prompt in ["   ","a","a"*12001]:
            self.assertEqual(self.client.post("/api/generate",json={"task":"assistant","prompt":prompt}).status_code,422)
        self.assertEqual(self.client.post("/api/generate",json={"task":"unknown","prompt":"Test input"}).status_code,422)
    def test_delete_history(self):
        job=self.client.post("/api/generate",json={"task":"summary","prompt":"Meeting is on Monday."}).json()
        self.assertEqual(self.client.delete("/api/history/"+str(job["id"])).status_code,200)
        self.assertEqual(self.client.delete("/api/history/"+str(job["id"])).status_code,404)
        self.assertEqual(self.client.delete("/api/history").status_code,200)
        self.assertEqual(self.client.get("/api/history").json(),[])
    def test_disabled_live(self):
        self.assertFalse(self.client.get("/api/health").json()["live_enabled"])
        self.assertEqual(self.client.post("/api/generate",json={"task":"email","prompt":"Write a note.","mode":"live"}).status_code,503)
    def test_cross_origin(self):
        r=self.client.post("/api/generate",headers={"Origin":"https://example.com"},json={"task":"email","prompt":"Write a note."})
        self.assertEqual(r.status_code,403)
    def test_live_mocked(self):
        response=MagicMock()
        response.json.return_value={"output":[{"type":"message","content":[{"type":"output_text","text":"Mock response."}]}],"usage":{"input_tokens":42,"output_tokens":12}}
        with patch.dict(os.environ,{"ENABLE_LIVE_AI":"true","OPENAI_API_KEY":"not-a-real-key"}),patch("backend.main.httpx.Client") as http:
            http.return_value.__enter__.return_value.post.return_value=response
            r=self.client.post("/api/generate",json={"task":"assistant","prompt":"Plan a project.","mode":"live"})
            self.assertEqual(r.status_code,201,r.text)
            self.assertEqual(r.json()["output"],"Mock response.")
            args=http.return_value.__enter__.return_value.post.call_args.kwargs
            self.assertFalse(args["json"]["store"])
            self.assertEqual(args["json"]["max_output_tokens"],1000)
        self.assertEqual(self.client.get("/api/usage").json()["input_tokens"],42)
    def test_daily_limit_not_reset_by_clear(self):
        with closing(connect()) as c,c:
            c.executemany("INSERT INTO live_attempts(created_at) VALUES (?)",[(now(),)]*20)
        self.client.delete("/api/history")
        with patch.dict(os.environ,{"ENABLE_LIVE_AI":"true","OPENAI_API_KEY":"not-a-real-key"}):
            self.assertEqual(self.client.post("/api/generate",json={"task":"assistant","prompt":"Plan a project.","mode":"live"}).status_code,429)

if __name__=="__main__": unittest.main()
