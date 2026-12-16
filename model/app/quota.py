"""One persistent reservation per paid attempt, shared by all requests."""
import os
import fcntl

LIMIT = 100


def reserve(path="/quota/attempts"):
    # Require explicit provisioning. No new budget on a missing or damaged file.
    try:
        with open(path, "r+b", buffering=0) as ledger:
            fcntl.flock(ledger, fcntl.LOCK_EX)
            used = ledger.read(LIMIT + 1)
            if len(used) >= LIMIT or used != b"+" * len(used):
                return False
            if ledger.write(b"+") != 1:
                return False
            os.fsync(ledger.fileno())
            return True
    except OSError:
        return False
