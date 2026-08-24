# Retrayce Web App

Hi team! 👋 Welcome to the GitHub repository for the Retrayce web app. 

Below you'll find everything you need to get the app running locally on your own machine, connect it to the M5 Stack, and manage our team's Raspberry Pi deployment.

## 💻 Local Development Setup

To run this project on your own PC, make sure you have **[Node.js](https://nodejs.org/)** installed.

1. **Clone the repository** to your local machine:
   ```bash
   git clone git@github.com:steveprocoder/RetrayceApp.git
   ```
2. **Navigate into the folder** and install the dependencies:
   ```bash
   cd RetrayceApp
   npm install
   ```
3. **Start the development server:**
   ```bash
   npm run dev
   ```

### Accessing the Website Locally
Once the server is running, you can access the website from any device that is connected to the **same WiFi network** as your PC. Check your terminal for the exact local network address it gives you (it usually looks something like `http://xx.xx.xx.xx:8443`).

---

## 🔌 M5 Stack Configuration & Firmware

### Web App Configuration
For the web app to communicate with the M5 Stack, they **must be on the same WiFi network**. 

You will need to manually point the web app to the M5 Stack's IP address:
1. Open `src/lib/store.tsx`.
2. Locate the `M5STACK_IP` variable at the top of the file.
3. Replace the value with your M5 Stack's current IP address.

### M5 Stack Stick S3 Firmware
The code that runs on the M5 Stack Stick S3 device itself is also included in this repository.
* **File Location:** You can find the code at `BASE_M5_CODE/BASE_M5_CODE.ino` (or `BASE_M5_CODE\BASE_M5_CODE.ino` on Windows).
* **Editing & Flashing:** This file contains the C++ code that needs to be flashed to the base of the M5 Stick. You can open, edit, and flash this file to your device using the **[Arduino IDE](https://www.arduino.cc/en/software)**.
---

## 🍓 Team Raspberry Pi Guide

We have a dedicated Raspberry Pi set up to run this application headless (without a monitor) and it will **automatically run on boot**.

### Connecting the Pi to WiFi & Finding the IP
If you are moving the Pi to a new network, follow these steps:
1. Turn off the Pi and remove the SD card.
2. Plug the SD card into your laptop.
3. Open the `wifi.txt` file on the SD card and update it with the new WiFi credentials.
4. Put the SD card back into the Pi and turn it on.
5. Wait for about 1 minute while it connects.
6. Turn the Pi off, remove the SD card, and plug it back into your laptop. 
7. Open the newly generated `pi_ip.txt` file to find the Pi's new IP address.
8. Put the SD card back in the Pi, power it on, and you can now access the web app at that IP address!

### Updating the Code on the Pi
The live codebase on the Raspberry Pi is located at:
`/home/oscar/ReactApp`

To push new updates to the Pi, you have a few options, but all involve connecting to the Pi with a monitor.
* **Using Git:** Run `cd ReactApp` on the Pi and run `git pull`. BUT I've not setup git or any ssh keys so will require setup.
* **Manual Transfer:** Download the files and transfer them.
* **USB Stick (Recommended for speed):** If it's a large update or you don't want to SSH, just load the updated repository onto a USB stick and copy the files directly into `/home/oscar/ReactApp`.

## 🤝 How to Contribute (For Team Members)

Because this repository is public but protected, you cannot push changes directly to the `main` branch. Instead, we use the "Fork and Pull" workflow.

1. **Fork the Repository:** Click the "Fork" button in the top right corner of this GitHub page to create a personal copy of the project on your own account.
2. **Clone Your Fork:** Open your terminal and clone *your* new forked repository to your PC:
   `git clone git@github.com:YOUR_USERNAME/RetrayceApp.git`
3. **Make Your Changes:** Open the code, make your updates, and test them locally.
4. **Push to Your Fork:** 
   `git add .`
   `git commit -m "Description of what I changed"`
   `git push`
5. **Open a Pull Request:** Go back to your forked repository on GitHub. You will see a banner prompting you to "Compare & pull request." Click it, write a brief description of your changes, and submit it for review!