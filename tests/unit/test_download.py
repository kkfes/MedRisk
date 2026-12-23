import hashlib

import pytest

from data.download import ChecksumError, Source, fetch

CONTENT = b"1,2,3\n"


def make_source(*urls: str) -> Source:
    return Source(filename="sample.csv", urls=urls, sha256=hashlib.sha256(CONTENT).hexdigest())


def test_uses_the_next_address_when_the_first_one_fails(tmp_path):
    def read(url: str) -> bytes:
        if url == "https://down.example":
            raise OSError("unreachable")
        return CONTENT

    path = fetch(make_source("https://down.example", "https://up.example"), tmp_path, read)

    assert path.read_bytes() == CONTENT


def test_rejects_content_with_another_checksum(tmp_path):
    with pytest.raises(ChecksumError):
        fetch(make_source("https://changed.example"), tmp_path, lambda url: b"changed")

    assert not (tmp_path / "sample.csv").exists()


def test_does_not_download_a_valid_file_again(tmp_path):
    (tmp_path / "sample.csv").write_bytes(CONTENT)

    def read(url: str) -> bytes:
        raise AssertionError("must not be called")

    assert fetch(make_source("https://any.example"), tmp_path, read).exists()
