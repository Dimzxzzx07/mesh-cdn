#!/bin/bash
set -e

echo "Building WebAssembly modules..."

mkdir -p src/wasm/crypto
mkdir -p src/wasm/compression

OPENSSL_PATH=$(pkg-config --cflags --libs openssl 2>/dev/null || echo "")
if [ -z "$OPENSSL_PATH" ]; then
    if [ -f "/usr/include/openssl/evp.h" ]; then
        OPENSSL_PATH="-I/usr/include"
    elif [ -f "/usr/local/include/openssl/evp.h" ]; then
        OPENSSL_PATH="-I/usr/local/include"
    fi
fi

echo "Using OpenSSL flags: $OPENSSL_PATH"
echo "Building crypto WASM..."
emcc src/wasm/crypto/wasm_crypto.cpp \
  -o src/wasm/crypto/wasm_crypto.js \
  -s WASM=1 \
  -s EXPORTED_FUNCTIONS='["_malloc", "_free"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall", "cwrap"]' \
  -s MODULARIZE=1 \
  -s EXPORT_NAME="initWasmCrypto" \
  -s ALLOW_MEMORY_GROWTH=1 \
  -O3 \
  $OPENSSL_PATH \
  -lssl -lcrypto

echo "Building compression WASM..."
emcc src/wasm/compression/wasm_zstd.cpp \
  -o src/wasm/compression/wasm_zstd.js \
  -s WASM=1 \
  -s EXPORTED_FUNCTIONS='["_malloc", "_free"]' \
  -s EXPORTED_RUNTIME_METHODS='["ccall", "cwrap"]' \
  -s MODULARIZE=1 \
  -s EXPORT_NAME="initWasmZstd" \
  -s ALLOW_MEMORY_GROWTH=1 \
  -O3 \
  -lzstd

echo "WebAssembly build complete!"
