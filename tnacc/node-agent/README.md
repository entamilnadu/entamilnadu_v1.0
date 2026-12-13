# TNACC Node Agent 0.1.0

The agent connects a college-owned Linux server to the TNACC control plane using outbound HTTPS. It detects basic hardware, redeems a one-time token, sends heartbeats, verifies Ed25519-signed desired configuration, and stores the last-known-good configuration.

It does not run remote shell commands, execute arbitrary container images, or start/stop model servers in this release.

## Requirements

- Linux server with Python 3.10+
- Outbound HTTPS access to the TNACC control plane
- nvidia-smi for NVIDIA GPU discovery (optional; CPU-only nodes can enroll)
- TNACC Ed25519 public configuration-verification PEM
- An approved college and a valid one-time enrollment token

## Install and enroll

    python3 -m venv .venv
    . .venv/bin/activate
    pip install -r requirements.txt
    sudo install -d -m 0750 -o "$USER" -g "$USER" /var/lib/tnacc
    python agent.py --state-dir /var/lib/tnacc enroll \
      --control-plane https://YOUR_TNACC_HOST \
      --node-name college-a-gpu-01

The token is requested with a hidden terminal prompt; do not put it in shell history or command-line arguments. The returned node credential is written to state.json with owner-only permissions.

The node is enrolled as pending_approval. A TNACC administrator must approve it before it receives any configuration.

## Run

Copy the public verification key to a protected path, for example /etc/tnacc/config-public.pem, then run:

    python agent.py --state-dir /var/lib/tnacc run \
      --verify-key /etc/tnacc/config-public.pem \
      --poll-seconds 30

Run it under a dedicated unprivileged operating-system account and a systemd service in production. Protect the state directory and back it up securely.

## Local files

- state.json — control-plane URL, node ID and unique node credential (mode 0600)
- desired-config.json — latest verified signed configuration envelope (mode 0600)

The agent retains the last-known-good file if the control plane is unreachable or a new signature fails verification. Keep the verification public key current when TNACC rotates signing keys.

## Transport and trust

The agent rejects non-HTTPS control-plane URLs except localhost for development. It uses the operating system's TLS trust store and does not disable certificate verification. The node credential is a bearer secret, so always use HTTPS and revoke/re-enrol a node if its state file is compromised.

The initial release uses per-node bearer credentials over TLS. Client-certificate mTLS, credential rotation, model runtime deployment, and signed agent updates are later hardening milestones.
