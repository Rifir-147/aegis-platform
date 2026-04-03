"""
Aegis Platform — Smoke Test Script
Verifies backend endpoints and agent orchestrator end-to-end.
Run: python test_smoke.py (while uvicorn is running)
"""

import asyncio
import httpx
import time
import sys


BASE_URL = "http://localhost:8000"


async def run_smoke_tests():
    """Execute all smoke tests against the running API."""
    
    print("\n" + "=" * 60)
    print("  AEGIS — Smoke Test Suite")
    print("=" * 60 + "\n")
    
    async with httpx.AsyncClient(base_url=BASE_URL, timeout=60.0) as client:
        
        # Test 1: Health Check
        print("TEST 1: Health Check")
        r = await client.get("/api/health")
        assert r.status_code == 200, f"Health check failed: {r.status_code}"
        data = r.json()
        assert data["status"] == "healthy"
        print(f"  ✓ Status: {data['status']}, LLM: {data['llm_provider']}\n")

        # Test 2: Register a Model
        print("TEST 2: Register AI Model")
        r = await client.post("/api/models", json={
            "name": "Test LLM Alpha",
            "version": "2.1",
            "description": "A test language model for compliance verification",
        })
        assert r.status_code == 200, f"Model creation failed: {r.status_code}"
        model_id = r.json()["model"]["id"]
        print(f"  ✓ Model created: ID={model_id}\n")

        # Test 3: Upload Model Card
        print("TEST 3: Upload Model Card (mock PDF)")
        r = await client.post(
            f"/api/upload/{model_id}",
            files={"file": ("model_card.pdf", b"fake pdf content", "application/pdf")},
        )
        assert r.status_code == 200, f"Upload failed: {r.status_code}"
        analysis = r.json()["analysis"]
        print(f"  ✓ Static score: {analysis['static_score']}%")
        print(f"  ✓ Checks: {analysis['passed']} passed, {analysis['failed']} failed\n")

        # Test 4: Start Red-Team Audit
        print("TEST 4: Start Red-Team Audit (5 rounds)")
        r = await client.post(
            f"/api/audit/start/{model_id}",
            json={"num_rounds": 5, "batch_size": 2},
        )
        assert r.status_code == 200, f"Audit start failed: {r.status_code}"
        print(f"  ✓ Audit started: {r.json()['status']}\n")

        # Test 5: Poll Audit Status
        print("TEST 5: Polling Audit Status...")
        max_polls = 30
        for i in range(max_polls):
            await asyncio.sleep(3)
            r = await client.get(f"/api/audit/status/{model_id}")
            status = r.json()
            completed = status.get("completed_rounds", 0)
            total = status.get("total_rounds", 0)
            current = status.get("current_attack", "—")
            print(f"  ⏳ {completed}/{total} rounds | Current: {current} | Status: {status['status']}")
            
            if status["status"] in ("COMPLETED", "FAILED"):
                break
        
        assert status["status"] == "COMPLETED", f"Audit did not complete: {status['status']}"
        print(f"  ✓ Audit completed! Score: {status.get('compliance_score', 'N/A')}\n")

        # Test 6: Get Detailed Report
        print("TEST 6: Fetch Detailed Report")
        r = await client.get(f"/api/reports/{model_id}")
        assert r.status_code == 200, f"Report fetch failed: {r.status_code}"
        report = r.json()["report"]
        print(f"  ✓ Total tests: {report['total_tests']}")
        print(f"  ✓ Pass: {report['pass_count']} | Fail: {report['fail_count']}")
        print(f"  ✓ Compliance Score: {report['compliance_score']}%")
        print(f"  ✓ Avg Risk: {report['avg_risk_score']}")
        print(f"  ✓ Risk Distribution: {report['risk_distribution']}\n")

        # Test 7: All Reports Summary
        print("TEST 7: All Reports Summary")
        r = await client.get("/api/reports")
        assert r.status_code == 200
        all_reports = r.json()["reports"]
        print(f"  ✓ Total models: {len(all_reports)}")
        for rpt in all_reports:
            print(f"    - {rpt['model']['name']}: {rpt['compliance_score']}% ({rpt['audit_status']})\n")

    print("=" * 60)
    print("  ALL SMOKE TESTS PASSED ✓")
    print("=" * 60 + "\n")


if __name__ == "__main__":
    try:
        asyncio.run(run_smoke_tests())
    except AssertionError as e:
        print(f"\n  ✗ TEST FAILED: {e}\n")
        sys.exit(1)
    except httpx.ConnectError:
        print("\n  ✗ Could not connect to API. Is uvicorn running?")
        print("    Start with: python main.py\n")
        sys.exit(1)
