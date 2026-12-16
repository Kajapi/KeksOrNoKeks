"""Offline-Test ohne Zugriffe auf das Produktionskontingent."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'model' / 'app'))
from quota import reserve

with tempfile.TemporaryDirectory() as folder:
    ledger = Path(folder) / 'attempts'
    assert not reserve(ledger)
    ledger.touch()
    with ThreadPoolExecutor(12) as pool:
        assert sum(pool.map(reserve, [ledger] * 120)) == 100
    assert ledger.stat().st_size == 100
    assert not reserve(ledger)
    ledger.write_bytes(b'bad')
    assert not reserve(ledger)
