"""Download the public training datasets into data/raw/ (git-ignored).

Every file is pinned by its SHA-256, so any of the listed addresses may serve it:
a file with another content is rejected.

    python -m data.download
"""

import hashlib
import json
import sys
import urllib.request
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

RAW_DIR = Path(__file__).parent / "raw"


class ChecksumError(RuntimeError):
    """The downloaded content is not the pinned version of the dataset."""


@dataclass(frozen=True)
class Source:
    filename: str
    urls: tuple[str, ...]
    sha256: str


SOURCES = {
    "cleveland": Source(
        filename="processed.cleveland.data",
        urls=(
            "https://archive.ics.uci.edu/ml/machine-learning-databases/heart-disease/"
            "processed.cleveland.data",
            "https://raw.githubusercontent.com/nyuvis/datasets/"
            "217d1732c214aeb97d76c21fa64370a738fa5d58/heart/processed.cleveland.data",
        ),
        sha256="a74b7efa387bc9d108d7d0115d831fe9b414b29ae7124f331b622b4efa0427c8",
    ),
    # UCI no longer distributes this dataset, therefore only a pinned copy is listed.
    "pima": Source(
        filename="pima-indians-diabetes.data.csv",
        urls=(
            "https://raw.githubusercontent.com/jbrownlee/Datasets/"
            "d20fcb6402ae34e653d4513b00f39257bb37ed7f/pima-indians-diabetes.data.csv",
        ),
        sha256="6bfe5d0f379d17a0e0819b996407e3c09bf80febd4287f2ed212190dfff154af",
    ),
}

# NHANES: file name -> first year of the cycle, which is part of the address.
NHANES_YEARS = {"G": 2011, "H": 2013, "I": 2015, "P": 2017, "L": 2021}
NHANES_CHECKSUMS = json.loads((Path(__file__).parent / "nhanes_checksums.json").read_text())


def nhanes_source(filename: str) -> Source:
    cycle = "P" if filename.startswith("P_") else filename[-5]
    return Source(
        filename=f"nhanes/{filename}",
        urls=(
            "https://wwwn.cdc.gov/Nchs/Data/Nhanes/Public/"
            f"{NHANES_YEARS[cycle]}/DataFiles/{filename}",
        ),
        sha256=NHANES_CHECKSUMS[filename],
    )


def fetch_nhanes(directory: Path = RAW_DIR) -> Path:
    """Download all survey files, about 120 MB, and return their directory."""
    for filename in NHANES_CHECKSUMS:
        fetch(nhanes_source(filename), directory)
    return directory / "nhanes"


def read_url(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=30) as response:
        return response.read()


def fetch(
    source: Source, directory: Path = RAW_DIR, read: Callable[[str], bytes] = read_url
) -> Path:
    """Return the path of the verified file, downloading it when necessary."""
    path = directory / source.filename
    if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == source.sha256:
        return path

    problems = []
    checksum_failed = False
    for url in source.urls:
        try:
            content = read(url)
        except OSError as error:
            problems.append(f"{url}: {error}")
            continue
        if hashlib.sha256(content).hexdigest() != source.sha256:
            checksum_failed = True
            problems.append(f"{url}: the content differs from the pinned version")
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
        return path

    error_type = ChecksumError if checksum_failed else ConnectionError
    raise error_type(f"{source.filename} was not downloaded.\n" + "\n".join(problems))


def main() -> int:
    for name, source in SOURCES.items():
        print(f"{name}: {fetch(source)}")
    print(f"nhanes: {fetch_nhanes()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
