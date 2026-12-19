import unittest

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

from agent import canonical_json, verify_envelope


class SignatureTests(unittest.TestCase):
    def setUp(self):
        self.private_key = Ed25519PrivateKey.generate()
        self.public_key = self.private_key.public_key()
        self.payload = {
            "node_id": "node-123",
            "version": 7,
            "config": {"runtime": "vllm", "models": [], "policies": {"allow_training": False}}
        }

    def test_canonical_json_sorts_nested_keys(self):
        self.assertEqual(
            canonical_json({"b": 1, "a": {"z": 2, "c": 3}}),
            b'{"a":{"c":3,"z":2},"b":1}'
        )

    def test_valid_signature_is_accepted(self):
        signature = self.private_key.sign(canonical_json(self.payload))
        import base64
        envelope = {"algorithm": "Ed25519", "payload": self.payload, "signature": base64.b64encode(signature).decode("ascii")}
        self.assertEqual(verify_envelope(envelope, self.public_key, "node-123"), self.payload)

    def test_wrong_node_is_rejected(self):
        signature = self.private_key.sign(canonical_json(self.payload))
        import base64
        envelope = {"algorithm": "Ed25519", "payload": self.payload, "signature": base64.b64encode(signature).decode("ascii")}
        with self.assertRaises(ValueError):
            verify_envelope(envelope, self.public_key, "different-node")

    def test_tampered_payload_fails_verification(self):
        signature = self.private_key.sign(canonical_json(self.payload))
        import base64
        envelope = {"algorithm": "Ed25519", "payload": dict(self.payload), "signature": base64.b64encode(signature).decode("ascii")}
        envelope["payload"]["version"] = 8
        with self.assertRaises(Exception):
            verify_envelope(envelope, self.public_key, "node-123")


if __name__ == "__main__":
    unittest.main()
