#!/bin/bash
set -e

CERT_DIR="./certs"
mkdir -p $CERT_DIR

echo "Generating SSL certificates for development..."

openssl genrsa -out $CERT_DIR/key.pem 2048

openssl req -new -key $CERT_DIR/key.pem -out $CERT_DIR/csr.pem -subj "/C=ID/ST=Jakarta/L=Jakarta/O=MeshCDN/CN=localhost"

openssl x509 -req -in $CERT_DIR/csr.pem -signkey $CERT_DIR/key.pem -out $CERT_DIR/cert.pem -days 365

rm $CERT_DIR/csr.pem

echo "Certificates generated in $CERT_DIR/"
echo " - key.pem (private key)"
echo " - cert.pem (certificate)"