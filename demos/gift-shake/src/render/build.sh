#!/bin/bash
# needs Embree 4.3.3 and Open Image Denoise 2.3.3 (official release tarballs) in $DL
DL=${DL:-$PWD/dl}; cd "$(dirname "$0")"
g++ -std=c++17 -O3 -march=native -ffast-math -fno-finite-math-only -w -o rt rt.cpp -I$DL/embree/include -I$DL/oidn/include -L$DL/embree/lib -L$DL/oidn/lib -lembree4 -lOpenImageDenoise -lpthread -Wl,-rpath,$DL/embree/lib -Wl,-rpath,$DL/oidn/lib
