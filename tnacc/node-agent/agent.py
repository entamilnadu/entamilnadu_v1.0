#!/usr/bin/env python3
"""TNACC node agent: enroll, report health, and verify signed desired configuration.

This first release intentionally does not execute remote commands or deploy containers.
"""
from __future__ import annotations

import argparse
import getpass
import json
import logging
import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

import psutil
import requests
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

VERSION = "0.1.0"
LOG = logging.getLogger("tnacc-node-agent")
STOP = False


def canonical_json(value: Any) -> bytes:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode("utf-8")


def require_secure_url(url: str) -> str:
    parsed = urlparse(url)
    if parsed.scheme != "https" and parsed.hostname not in {"localhost", "127.0.0.1"}:
        raise ValueError("The TNACC control plane must use HTTPS.")
    if parsed.scheme not in {"https", "http"} or not parsed.netloc:
        raise ValueError("Invalid control-plane URL.")
    return url.rstrip("/")


def atomic_write(path: Path, content: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chmod(path.parent, 0o700)
    fd, temp_name = tempfile.mkstemp(prefix=".tnacc-", dir=str(path.parent))
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
        os.chmod(temp_name, 0o600)
        os.replace(temp_name, path)
    finally:
        if os.path.exists(temp_name):
            os.unlink(temp_name)


def detect_gpus() -> list[dict[str, Any]]:
    try:
        result = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,memory.total", "--format=csv,noheader,nounits"],
            check=True, capture_output=True, text=True, timeout=5
        )
    except (FileNotFoundError, subprocess.SubprocessError):
        return []
    gpus: list[dict[str, Any]] = []
    for line in result.stdout.splitlines():
        parts = [part.strip() for part in line.split(",", 1)]
        if len(parts) != 2:
            continue
        try:
            memory_mb = int(float(parts[1]))
        except ValueError:
            memory_mb = 0
        gpus.append({"name": parts[0][:160], "memory_mb": max(0, memory_mb)})
    return gpus[:32]


def detect_hardware() -> dict[str, Any]:
    memory = psutil.virtual_memory()
    try:
        disk_bytes = int(psutil.disk_usage("/").total)
    except OSError:
        disk_bytes = 0
    return {
        "cpu_cores": max(1, os.cpu_count() or 1),
        "ram_bytes": int(memory.total),
        "disk_bytes": disk_bytes,
        "gpus": detect_gpus()
    }


def detect_resources() -> dict[str, float]:
    memory = psutil.virtual_memory()
    return {
        "cpu_percent": float(psutil.cpu_percent(interval=None)),
        "memory_percent": float(memory.percent)
    }


def load_state(state_dir: Path) -> dict[str, Any]:
    state_path = state_dir / "state.json"
    if not state_path.exists():
        raise RuntimeError("Node is not enrolled. Run the enroll command first.")
    state = json.loads(state_path.read_text(encoding="utf-8"))
    for required in ("control_plane", "node_id", "agent_token"):
        if not state.get(required):
            raise RuntimeError("Node state is incomplete. Re-enroll this node.")
    return state


def enroll(args: argparse.Namespace) -> None:
    control_plane = require_secure_url(args.control_plane)
    token = getpass.getpass("One-time TNACC enrollment token: ").strip()
    if not token:
        raise ValueError("An enrollment token is required.")
    payload = {
        "token": token,
        "node_name": args.node_name or socket.gethostname(),
        "hardware": detect_hardware(),
        "capabilities": {"inference": True, "embeddings": True, "training": False},
        "agent_version": VERSION
    }
    response = requests.post(control_plane + "/api/tnacc/nodes/enroll", json=payload, timeout=30)
    if not response.ok:
        raise RuntimeError("Enrollment failed: HTTP " + str(response.status_code) + " " + response.text[:300])
    result = response.json()
    if not result.get("node_id") or not result.get("agent_token"):
        raise RuntimeError("Control plane returned an incomplete enrollment response.")
    state_dir = Path(args.state_dir)
    state = {
        "control_plane": control_plane,
        "node_id": result["node_id"],
        "agent_token": result["agent_token"],
        "enrolled_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "agent_version": VERSION
    }
    atomic_write(state_dir / "state.json", json.dumps(state, indent=2).encode("utf-8"))
    LOG.info("Node enrolled as %s (%s). Awaiting TNACC approval.", result["node_id"], result.get("status"))


def load_public_key(path: Path) -> Ed25519PublicKey:
    if not path.is_file():
        raise RuntimeError("Ed25519 public verification key file was not found.")
    key = serialization.load_pem_public_key(path.read_bytes())
    if not isinstance(key, Ed25519PublicKey):
        raise RuntimeError("The supplied configuration verification key is not Ed25519.")
    return key


def verify_envelope(envelope: dict[str, Any], public_key: Ed25519PublicKey, node_id: str) -> dict[str, Any]:
    if envelope.get("algorithm") != "Ed25519":
        raise ValueError("Unsupported configuration signature algorithm.")
    payload = envelope.get("payload")
    signature = envelope.get("signature")
    if not isinstance(payload, dict) or not isinstance(signature, str):
        raise ValueError("Malformed signed configuration.")
    if payload.get("node_id") != node_id:
        raise ValueError("Configuration is addressed to a different node.")
    import base64
    public_key.verify(base64.b64decode(signature, validate=True), canonical_json(payload))
    return payload


def send_heartbeat(session: requests.Session, state: dict[str, Any]) -> None:
    payload = {
        "health": "healthy",
        "agent_version": VERSION,
        "resources": detect_resources()
    }
    response = session.post(
        state["control_plane"] + "/api/tnacc/nodes/" + state["node_id"] + "/heartbeat",
        json=payload, timeout=15
    )
    if response.status_code in (401, 403):
        raise RuntimeError("Node credential rejected or node disabled. Stop the agent and contact TNACC.")
    response.raise_for_status()


def sync_configuration(session: requests.Session, state: dict[str, Any], public_key: Ed25519PublicKey, state_dir: Path) -> None:
    response = session.get(
        state["control_plane"] + "/api/tnacc/nodes/" + state["node_id"] + "/config",
        timeout=20
    )
    if response.status_code == 202:
        LOG.info("Node is not yet approved or has no configuration.")
        return
    if response.status_code in (401, 403):
        raise RuntimeError("Node credential rejected or node disabled. Stop the agent and contact TNACC.")
    response.raise_for_status()
    payload = verify_envelope(response.json(), public_key, state["node_id"])
    config_path = state_dir / "desired-config.json"
    previous_version = 0
    if config_path.exists():
        try:
            previous = json.loads(config_path.read_text(encoding="utf-8"))
            previous_version = int(previous.get("payload", {}).get("version", 0))
        except (ValueError, TypeError, json.JSONDecodeError):
            previous_version = 0
    current_version = int(payload.get("version", 0))
    if current_version > previous_version:
        atomic_write(config_path, json.dumps(response.json(), ensure_ascii=False, indent=2).encode("utf-8"))
        LOG.info("Verified and stored desired configuration revision %s.", current_version)


def run_agent(args: argparse.Namespace) -> None:
    state_dir = Path(args.state_dir)
    state = load_state(state_dir)
    public_key = load_public_key(Path(args.verify_key))
    session = requests.Session()
    session.headers.update({
        "Authorization": "Bearer " + state["agent_token"],
        "User-Agent": "tnacc-node-agent/" + VERSION
    })
    poll_seconds = max(15, min(args.poll_seconds, 300))
    LOG.info("Starting TNACC node agent for node %s.", state["node_id"])

    global STOP
    def stop_handler(_signum: int, _frame: Any) -> None:
        global STOP
        STOP = True
    signal.signal(signal.SIGTERM, stop_handler)
    signal.signal(signal.SIGINT, stop_handler)

    while not STOP:
        try:
            send_heartbeat(session, state)
            sync_configuration(session, state, public_key, state_dir)
        except requests.RequestException as error:
            LOG.warning("Control-plane connection failed: %s", error)
        except RuntimeError:
            raise
        except Exception:
            LOG.exception("Node agent cycle failed.")
        for _ in range(poll_seconds):
            if STOP:
                break
            time.sleep(1)
    LOG.info("TNACC node agent stopped.")


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="TNACC federated compute node agent")
    parser.add_argument("--state-dir", default=os.environ.get("TNACC_STATE_DIR", "/var/lib/tnacc"))
    subparsers = parser.add_subparsers(dest="command", required=True)
    enrollment = subparsers.add_parser("enroll", help="Redeem a one-time college enrollment token")
    enrollment.add_argument("--control-plane", required=True)
    enrollment.add_argument("--node-name", default="")
    enrollment.set_defaults(func=enroll)
    runner = subparsers.add_parser("run", help="Send heartbeats and synchronise signed configuration")
    runner.add_argument("--verify-key", required=True, help="Path to TNACC Ed25519 public verification key")
    runner.add_argument("--poll-seconds", type=int, default=30)
    runner.set_defaults(func=run_agent)
    return parser


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    args = build_parser().parse_args()
    try:
        args.func(args)
        return 0
    except KeyboardInterrupt:
        return 130
    except Exception as error:
        LOG.error("%s", error)
        return 1


if __name__ == "__main__":
    sys.exit(main())
