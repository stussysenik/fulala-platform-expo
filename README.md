# Fulala Platform (Expo / React Native)

A cross-platform mobile application for **Fulala** — built with Expo (SDK 57), React Native 0.86, React 19, and TypeScript. 

The application serves as both a **Guest Ordering Experience** and a **Staff Kitchen Display System (KDS) / Command Center**, dynamically routing users based on staff authentication state.

---

## 🌟 Key Features

### 🍽️ Guest Experience
- **Interactive Menu**: Multi-category browsing, search, and allergen filtering (`gluten`, `dairy`, `nuts`, `soy`, etc.).
- **Item Details & Customization**: Dynamic variant options, special instructions, and allergen warnings.
- **Guest Cart**: Real-time totals, quantity adjustments, and persistent local storage.
- **Checkout & Payment**: Streamlined order placement integrated with Stripe React Native.
- **Real-Time Order Tracker**: Live order progress visualization walking through the state machine transitions.

### 👨‍🍳 Staff Command Center & KDS
- **Live Kitchen Board**: Real-time ticket management for active kitchen and service staff.
- **Order State Management**: Complete order details with one-tap status transitions (`submitted` → `preparing` → `ready` → `served` → `completed`).
- **Staff Authentication**: Secure PIN / password authentication backed by `expo-secure-store` and Convex session tokens.

### ⚙️ Core Architecture & Design
- **Canonical State Machine**: Pure TypeScript order state engine (`src/domain/orderStateMachine.ts`) enforcing valid state transitions and order-type variations (`dine_in`, `takeout`, `delivery`, `retail`).
- **Design System & Typography**: Custom typography stack utilizing **Cormorant Garamond**, **DM Mono**, and **Inter** loaded via a font gate (`FontGate`), supporting full light and dark themes.
- **Real-Time Data Backend**: Powered by **Convex** for reactive database updates and state synchronization.
- **Internationalization (i18n)**: Context-driven translation provider supporting multi-language user interfaces.

---

## 📁 Project Structure

```
fulala-platform-expo/
├── App.tsx                    # Main entry point & context provider wrapper
├── app.json                   # Expo app configuration
├── package.json               # Dependencies and scripts
├── tsconfig.json              # TypeScript configuration
└── src/
    ├── components/            # Reusable UI components (ItemImage, EmptyState, Reveal)
    ├── domain/                # Pure business logic (orderStateMachine, orderType, allergens, orderPayments)
    ├── i18n/                  # Multi-language strings & I18nProvider
    ├── lib/                   # Convex backend client, guest cart context, API handlers, auth session
    ├── navigation/            # RootNavigator, GuestStack, StaffStack, GuestTabs, navigation types
    ├── screens/
    │   ├── guest/             # Menu, ItemDetail, Cart, Checkout, Tracker screens
    │   └── staff/             # Board (KDS), OrderDetail, Login screens
    └── theme/                 # FontGate, typography, design tokens, light/dark ThemeProvider
```

---

## 🛠️ Tech Stack

- **Framework**: [Expo SDK 57](https://docs.expo.dev/) (React Native 0.86.2, React 19.2.3)
- **Language**: TypeScript 6.0
- **Navigation**: React Navigation 7 (`@react-navigation/native-stack`, `@react-navigation/bottom-tabs`)
- **Backend & Realtime**: [Convex](https://convex.dev/) (`convex`)
- **Authentication & Storage**: `@react-native-async-storage/async-storage`, `expo-secure-store`
- **Payments**: `@stripe/stripe-react-native`
- **Animations & UI**: `react-native-reanimated`, `react-native-gesture-handler`, Expo Google Fonts

---

## 🚀 Getting Started

### Prerequisites

Ensure you have Node.js (v18+) and `npm` installed. For testing on devices or emulators, set up [Expo Go](https://expo.dev/go) or Xcode / Android Studio.

### Installation

```bash
# Clone the repository
git clone https://github.com/stussysenik/fulala-platform-expo.git
cd fulala-platform-expo

# Install dependencies
npm install
```

### Running the App

```bash
# Start Expo dev server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run in web browser
npm run web
```

### Type Checking

Verify TypeScript compilation cleanly without emitting build artifacts:

```bash
npx tsc --noEmit
```

---

## 📄 License

This project is licensed under the terms included in the [`LICENSE`](LICENSE) file.
