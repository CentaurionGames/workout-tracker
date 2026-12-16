# Run by the workflow while the Firebase emulators are up.
set -e
npm run test:emulator
mkdir -p shots
npx vite preview --outDir dist-emulator --port 4173 &
trap "kill $!" EXIT
sleep 3
node e2e/sync.mjs http://localhost:4173/workout-tracker/ shots
