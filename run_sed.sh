#!/bin/bash
sed -i 's/toast.success("Run saved successfully!")/toast.success("러닝 기록이 저장되었습니다!")/g' src/App.tsx
sed -i 's/toast.error("Failed to save run.")/toast.error("기록 저장에 실패했습니다.")/g' src/App.tsx
sed -i 's/toast.error("Storage not initialized")/toast.error("스토리지 초기화 전입니다.")/g' src/App.tsx
sed -i 's/toast.error("Please take a verification photo!")/toast.error("인증 사진을 촬영해주세요!")/g' src/App.tsx
sed -i 's/toast.error("올바른 거리를 입력해주세요.")/toast.error("올바른 거리를 입력해주세요.")/g' src/App.tsx
sed -i 's/toast.error("Geolocation not supported")/toast.error("위치 기능이 지원되지 않습니다.")/g' src/App.tsx
sed -i 's/toast.error("GPS Error: "/toast.error("GPS 오류: "/g' src/App.tsx
sed -i 's/toast.success("Outdoor run saved and shared!")/toast.success("러닝 기록이 저장 및 공유되었습니다!")/g' src/App.tsx
sed -i 's/toast.success("Indoor run saved and shared!")/toast.success("러닝 기록이 저장 및 공유되었습니다!")/g' src/App.tsx
sed -i 's/toast.success('"'"'Shared to crew feed!'"'"')/toast.success("크루 피드에 공유되었습니다!")/g' src/App.tsx
sed -i 's/toast.error("You must be in a crew to post to one.")/toast.error("크루에 가입해야 게시글을 작성할 수 있습니다.")/g' src/App.tsx
sed -i 's/toast.success(`Posted to ${visibility}!`);/toast.success(`${visibility}에 공유되었습니다!`);/g' src/App.tsx
sed -i 's/toast.success('"'"'크루가 성공적으로 생성되었습니다!'"'"')/toast.success("크루가 성공적으로 생성되었습니다!")/g' src/App.tsx
sed -i 's/toast.error('"'"'Failed to create crew.'"'"')/toast.error("크루 생성에 실패했습니다.")/g' src/App.tsx
sed -i 's/toast.error('"'"'Failed to load crews.'"'"')/toast.error("크루 목록을 불러오지 못했습니다.")/g' src/App.tsx
sed -i 's/toast.success(`${targetMember.nickname} has been removed.`)/toast.success(`${targetMember.nickname} 멤버가 방출되었습니다.`)/g' src/App.tsx

sed -i 's/alert("Location access is required for tracking your run. Please enable it in your browser settings.")/alert("러닝을 기록하려면 위치 정보 접근 권한이 필요합니다. 브라우저 설정에서 활성화해주세요.")/g' src/App.tsx

sed -i 's/Loading Fitness Hub.../피트니스 허브를 불러오는 중.../g' src/App.tsx
sed -i 's/"Fitness & Social Hub"/"피트니스 \& 소셜 허브"/g' src/App.tsx
sed -i 's/Connect, Track, and Evolve your 3D Self./기록을 남기고, 성장하고, 크루원들과 연결되세요./g' src/App.tsx
sed -i 's/Continue with Google/Google로 계속하기/g' src/App.tsx
sed -i 's/Login as Test User/테스트 유저로 로그인/g' src/App.tsx
sed -i 's/Loading.../불러오는 중.../g' src/App.tsx
sed -i 's/Load More/더 보기/g' src/App.tsx

sed -i 's/>Recent Sessions</>최근 활동 기록</g' src/App.tsx
sed -i 's/No sessions yet./아직 활동 기록이 없습니다./g' src/App.tsx
sed -i 's/Machine connected! Run started./기기가 연결되었습니다! 러닝이 시작되었습니다./g' src/App.tsx
sed -i 's/Camera access failed or scanner error./카메라 접근에 실패했거나 스캐너에 오류가 발생했습니다./g' src/App.tsx

