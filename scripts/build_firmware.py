#!/usr/bin/env python3
"""
Builds and verifies the modernized Tenda F6 V5 (V12.02.01.74_multi_US) firmware .bin
with zero alteration to MIPS kernel/driver code or post-web .data sections.
"""

import json
import lzma
import os
import re
import struct
import zlib

from bn_translations import build_bn_json

INPUT_BIN = "public/assets/aistudio/IPv6_in_GUI_V12.02.01.74_multi_US_fc727924.txt"
OUTPUT_BIN = "public/firmware/Tenda_F6V5_Futuristic_V12.02.01.74_multi.bin"

RAM_BASE = 0x80000400
TABLE_OFF = 0x1C7A90
TABLE_COUNT = 64
WEB_DATA_START = 0x1C7EA0
WEB_DATA_END = 0x2C12F6  # Post-web Wi-Fi MIB / driver .data starts right here; NEVER shift!
BOOT_STUB_END = 0x2834


def minify_css(css: str) -> str:
    css = re.sub(r"/\*[\s\S]*?\*/", "", css)
    css = re.sub(r"\s+", " ", css)
    css = re.sub(r"\s*([{}:;,])\s*", r"\1", css)
    return css.replace(";}", "}").strip()


def minify_js_safe(js: str) -> str:
    lines = []
    for line in js.splitlines():
        s = line.strip()
        if not s or s.startswith("//"):
            continue
        lines.append(s)
    return "\n".join(lines)


def sum16_be(data: bytes) -> int:
    total = 0
    for i in range(0, len(data) - 1, 2):
        total += (data[i] << 8) | data[i + 1]
    if len(data) & 1:
        total += data[-1] << 8
    return total & 0xFFFF


def minify_js_esbuild(path: str) -> str:
    import subprocess

    esbuild = os.path.join("node_modules", ".bin", "esbuild")
    if os.path.exists(esbuild):
        res = subprocess.run(
            [esbuild, path, "--minify", "--charset=utf8"],
            check=True,
            capture_output=True,
            text=True,
        )
        return res.stdout
    return minify_js_safe(open(path, "r", encoding="utf-8").read())


def main() -> None:
    raw = open(INPUT_BIN, "rb").read()
    assert len(raw) == 958464, f"Unexpected input length: {len(raw)}"
    assert raw[:4] == b"RTK0", "Missing RTK0 header"
    assert raw[0x1C:0x20] == b"cs6c", "Missing cs6c header"

    rtk_len, rtk_crc = struct.unpack("<II", raw[4:12])
    assert rtk_len == len(raw)
    assert ((~zlib.crc32(raw[12:])) & 0xFFFFFFFF) == rtk_crc, "Input RTK0 CRC32 mismatch"

    start_addr, burn_addr, orig_cs6c_len = struct.unpack(">III", raw[0x20:0x2C])
    assert sum16_be(raw[0x2C : 0x2C + orig_cs6c_len]) == 0, "Input cs6c checksum invalid"

    # Decompress stock eCos image
    decomp = lzma.LZMADecompressor(format=lzma.FORMAT_ALONE)
    orig_img = decomp.decompress(raw[BOOT_STUB_END:])
    assert len(orig_img) == 3063752, f"Unexpected decompressed size: {len(orig_img)}"

    # Parse 64 GoAhead websRomPageIndex entries
    entries: list[tuple[str, bytes]] = []
    de_ref_keys: list[str] = []
    for i in range(TABLE_COUNT):
        p_path, p_page, size, pos = struct.unpack(
            ">IIII", orig_img[TABLE_OFF + i * 16 : TABLE_OFF + (i + 1) * 16]
        )
        path_off = p_path - RAM_BASE
        path_end = orig_img.find(b"\x00", path_off)
        path = orig_img[path_off:path_end].decode("ascii")
        page_off = p_page - RAM_BASE
        data = orig_img[page_off : page_off + size]
        entries.append((path, data))
        if path == "/lang/de/translate.json":
            de_ref_keys = list(json.loads(data.decode("utf-8")).keys())

    # Prepare patched web files (reclaiming legacy IE6 /fonts/icomoon.eot slot for /lang/bn/translate.json)
    import subprocess
    esbuild = os.path.join("node_modules", ".bin", "esbuild")
    if os.path.exists(esbuild):
        theme_css = subprocess.run(
            [esbuild, "scripts/webui/theme.css", "--minify", "--charset=utf8"],
            check=True,
            capture_output=True,
        ).stdout
    else:
        theme_css = minify_css(open("scripts/webui/theme.css", "r", encoding="utf-8").read()).encode("utf-8")
    custom_js = minify_js_esbuild("scripts/webui/custom.js").encode("utf-8")
    bn_json_bytes = json.dumps(
        build_bn_json(de_ref_keys), ensure_ascii=False, separators=(",", ":")
    ).encode("utf-8")

    patched_entries: list[tuple[str, bytes, bool]] = []
    for path, data in entries:
        if path == "/fonts/icomoon.eot":
            patched_entries.append(("/lang/bn/translate.json", bn_json_bytes, True))
        elif path == "/css/theme.css":
            patched_entries.append((path, theme_css, False))
        elif path == "/js/libs/custom.js":
            patched_entries.append((path, custom_js, False))
        elif path == "/js/libs/macro_config.js":
            txt = data.decode("utf-8").replace(
                '"en,zh,de,es,fr,hu,it,pl,pt,ro,tr"',
                '"en,bn,zh,de,es,fr,hu,it,pl,pt,ro,tr"',
            )
            assert '"en,bn,' in txt
            patched_entries.append((path, txt.encode("utf-8"), False))
        elif path == "/lang/b28n.js":
            txt = data.decode("utf-8")
            txt = txt.replace(
                'special={zh:"cn",',
                'special={bn:"bn","bn-bd":"bn","bn-in":"bn",zh:"cn",',
            )
            txt = txt.replace('en:"English",', 'en:"English",bn:"বাংলা",')
            assert 'bn:"বাংলা"' in txt
            b_data = txt.encode("utf-8")
            if os.path.exists(esbuild):
                b_data = subprocess.run([esbuild, "--minify", "--charset=utf8"], input=b_data, capture_output=True, check=True).stdout
            patched_entries.append((path, b_data, False))
        elif path == "/fonts/icomoon.svg":
            patched_entries.append((path, b"<svg/>", False))
        elif path == "/fonts/icomoon.woff":
            patched_entries.append((path, b"", False))
        elif path == "/js/libs/j_ajaxError.js":
            patched_entries.append((path, b"/* unused */", False))
        elif path.endswith(".js") and path not in ("/js/libs/custom.js", "/js/libs/macro_config.js", "/js/libs/j_ajaxError.js"):
            if os.path.exists(esbuild):
                m = subprocess.run([esbuild, "--loader=js", "--minify", "--charset=utf8"], input=data, capture_output=True, check=True).stdout
                patched_entries.append((path, m, False))
            else:
                patched_entries.append((path, data, False))
        elif path == "/css/style.css":
            txt = data.decode("utf-8")
            txt = (
                txt.replace(
                    "src:url(../fonts/icomoon.eot?16ldpc);src:url(../fonts/icomoon.eot?16ldpc#iefix) format('embedded-opentype'),",
                    "src:",
                )
                .replace(",url(../fonts/icomoon.woff?16ldpc) format('woff')", "")
                .replace(",url(../fonts/icomoon.svg?16ldpc#icomoon) format('svg')", "")
            )
            patched_entries.append((path, txt.encode("utf-8"), False))
        elif path == "/login.html":
            txt = data.decode("utf-8")
            # Expose language selector on login card & remove legacy inline margin interference
            txt = txt.replace('class="form-group ico-groups country none"', 'class="form-group ico-groups country"')
            patched_entries.append((path, txt.encode("utf-8"), False))
        elif path == "/index.html":
            txt = data.decode("utf-8")
            txt = txt.replace('style="background:#ed7020"', "")
            patched_entries.append((path, txt.encode("utf-8"), False))
        elif path == "/advanced.html":
            txt = data.decode("utf-8")
            txt = txt.replace('style="background:#f6f6f6;border-top:1px solid #e4e4e4"', "")
            patched_entries.append((path, txt.encode("utf-8"), False))
        elif path.endswith("/translate.json"):
            d = json.loads(data.decode("utf-8"))
            cleaned = {k: v for k, v in d.items() if not k.startswith("/*---")}
            comp = json.dumps(cleaned, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
            patched_entries.append((path, comp, False))
        else:
            patched_entries.append((path, data, False))

    # Build new decompressed image strictly within WEB_DATA_START .. WEB_DATA_END
    out_img = bytearray(orig_img)
    # Zero out web data block first
    out_img[WEB_DATA_START:WEB_DATA_END] = b"\x00" * (WEB_DATA_END - WEB_DATA_START)

    cursor = WEB_DATA_START
    for i, (path, data, path_changed) in enumerate(patched_entries):
        orig_p_path, _, _, orig_pos = struct.unpack(
            ">IIII", orig_img[TABLE_OFF + i * 16 : TABLE_OFF + (i + 1) * 16]
        )
        if path_changed:
            path_bytes = path.encode("ascii") + b"\x00"
            p_path_vaddr = RAM_BASE + cursor
            out_img[cursor : cursor + len(path_bytes)] = path_bytes
            cursor = (cursor + len(path_bytes) + 3) & ~3
        else:
            p_path_vaddr = orig_p_path

        p_page_vaddr = RAM_BASE + cursor
        if cursor + len(data) > WEB_DATA_END:
            raise RuntimeError(
                f"Web data overflow at {path}: need {cursor + len(data)}, max {WEB_DATA_END}"
            )
        out_img[cursor : cursor + len(data)] = data
        # Guarantee at least 1 NUL (0x00) byte after every file before 4-byte alignment
        cursor = (cursor + len(data) + 1 + 3) & ~3

        struct.pack_into(
            ">IIII",
            out_img,
            TABLE_OFF + i * 16,
            p_path_vaddr,
            p_page_vaddr,
            len(data),
            orig_pos,
        )

    assert bytes(out_img[WEB_DATA_END:]) == orig_img[WEB_DATA_END:], "Post-web .data modified!"
    web_used = cursor - WEB_DATA_START
    web_budget = WEB_DATA_END - WEB_DATA_START
    print(f"Web data packed: {web_used:,} / {web_budget:,} bytes ({web_budget - web_used:,} B free)")

    # Compress with exact Realtek LZMA parameters (5d 00 00 80 00)
    compressed = bytearray(
        lzma.compress(
            bytes(out_img),
            format=lzma.FORMAT_ALONE,
            filters=[
                {
                    "id": lzma.FILTER_LZMA1,
                    "preset": 9 | lzma.PRESET_EXTREME,
                    "dict_size": 8 * 1024 * 1024,
                    "lc": 3,
                    "lp": 0,
                    "pb": 2,
                }
            ],
        )
    )
    assert compressed[:5] == b"\x5d\x00\x00\x80\x00", f"Unexpected LZMA header: {compressed[:5].hex()}"
    # Realtek MIPS decompressor stub requires exact 64-bit LE uncompressed size (bytes 5..13);
    # 0xFFFFFFFFFFFFFFFF causes "LZMA: Too big uncompressed stream" halt.
    compressed[5:13] = struct.pack("<Q", len(out_img))
    compressed = bytes(compressed)

    # Construct cs6c payload: stub (0x002C..0x2834) + compressed LZMA + optional align pad + 2-byte sum16 checksum
    boot_stub = raw[0x2C:BOOT_STUB_END]
    body = bytearray(boot_stub + compressed)
    if len(body) % 2 == 1:
        body.append(0)
    # Append 2-byte big-endian checksum so sum16_be(body + cksum) == 0
    s = sum16_be(bytes(body))
    cksum = (-s) & 0xFFFF
    body.extend(struct.pack(">H", cksum))
    assert sum16_be(bytes(body)) == 0
    new_cs6c_len = len(body)

    total_payload_len = 0x2C + new_cs6c_len
    if total_payload_len > len(raw):
        raise RuntimeError(
            f"Compressed firmware exceeds stock flash image size ({total_payload_len} > {len(raw)})"
        )

    # Pad to exact stock file length (958,464 bytes) for clean flash compatibility
    out_raw = bytearray(len(raw))
    out_raw[0:0x1C] = raw[0:0x1C]
    out_raw[0x1C:0x20] = b"cs6c"
    struct.pack_into(">III", out_raw, 0x20, start_addr, burn_addr, new_cs6c_len)
    out_raw[0x2C : 0x2C + new_cs6c_len] = body

    # Finalize RTK0 length & inverted CRC32
    struct.pack_into("<I", out_raw, 4, len(out_raw))
    new_rtk_crc = (~zlib.crc32(out_raw[12:])) & 0xFFFFFFFF
    struct.pack_into("<I", out_raw, 8, new_rtk_crc)

    os.makedirs(os.path.dirname(OUTPUT_BIN), exist_ok=True)
    with open(OUTPUT_BIN, "wb") as f:
        f.write(out_raw)

    # Full round-trip verification of OUTPUT_BIN
    ver = open(OUTPUT_BIN, "rb").read()
    assert len(ver) == len(raw)
    v_len, v_crc = struct.unpack("<II", ver[4:12])
    assert v_len == len(ver)
    assert ((~zlib.crc32(ver[12:])) & 0xFFFFFFFF) == v_crc
    _, _, v_cs6c_len = struct.unpack(">III", ver[0x20:0x2C])
    assert sum16_be(ver[0x2C : 0x2C + v_cs6c_len]) == 0

    lz_out = ver[BOOT_STUB_END : 0x2C + v_cs6c_len - 2]
    assert lz_out[:5] == b"\x5d\x00\x00\x80\x00"
    assert struct.unpack("<Q", lz_out[5:13])[0] == len(orig_img), "Missing LZMA uncompressed size in header"
    v_decomp = lzma.LZMADecompressor(format=lzma.FORMAT_ALONE).decompress(lz_out)
    assert len(v_decomp) == len(orig_img)
    assert v_decomp[WEB_DATA_END:] == orig_img[WEB_DATA_END:]

    found_paths = []
    for i in range(TABLE_COUNT):
        p_path, p_page, size, _ = struct.unpack(
            ">IIII", v_decomp[TABLE_OFF + i * 16 : TABLE_OFF + (i + 1) * 16]
        )
        po = p_path - RAM_BASE
        pe = v_decomp.find(b"\x00", po)
        path = v_decomp[po:pe].decode("ascii")
        page_off = p_page - RAM_BASE
        pg = v_decomp[page_off : page_off + size]
        assert v_decomp[page_off + size] == 0, f"Missing trailing NUL byte after {path}"
        if path.endswith(".json"):
            json.loads(pg.decode("utf-8"))
        found_paths.append(path)

    assert "/lang/bn/translate.json" in found_paths
    print(
        f"VERIFIED OK: {OUTPUT_BIN} ({len(ver):,} bytes, cs6c_len={v_cs6c_len:,}, "
        f"RTK0_CRC=0x{v_crc:08x}, files={len(found_paths)})"
    )


if __name__ == "__main__":
    main()
