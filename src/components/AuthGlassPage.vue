<template>
  <div class="min-h-screen bg-[#030407] text-[#F5F7FF] relative overflow-hidden flex flex-col justify-between">
    <!-- Subtle Midnight & Electric Cobalt Backdrop -->
    <div
      class="pointer-events-none absolute -top-32 right-[12%] w-[540px] h-[540px] rounded-full bg-[#1558C9]/20 blur-[140px]"
    ></div>
    <div
      class="pointer-events-none absolute bottom-0 left-[-8%] w-[440px] h-[440px] rounded-full bg-[#BFE268]/10 blur-[130px]"
    ></div>

    <!-- Minimal Top Header -->
    <header class="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <button
        type="button"
        @click="$emit('close')"
        class="flex items-center gap-2.5 text-sm font-grotesk font-semibold tracking-tight text-white hover:text-[#BFE268] transition-colors"
      >
        <span class="w-2.5 h-2.5 rounded-sm bg-[#BFE268] rotate-45 block"></span>
        BRIEFREADY
      </button>

      <div class="flex items-center gap-5 text-xs text-[#B8C7E8]">
        <button type="button" @click="$emit('close')" class="hover:text-white transition-colors">
          Main Page
        </button>
        <button type="button" @click="$emit('guest')" class="hover:text-[#BFE268] transition-colors">
          Continue as Guest →
        </button>
      </div>
    </header>

    <!-- Main Split-Container Auth Card + Animated Image Side -->
    <main class="relative z-10 flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
      <div
        class="w-full max-w-5xl rounded-[28px] border border-white/15 bg-[#070B16]/90 backdrop-blur-2xl shadow-[0_32px_90px_rgba(0,0,0,0.85)] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        <!-- LEFT SIDE: Clean Auth Form Container -->
        <div class="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
          <div class="space-y-6">
            <!-- Smooth Gliding Pill Mode Switcher -->
            <div class="relative grid grid-cols-2 p-1 rounded-full bg-[#030407] border border-white/10 max-w-xs">
              <div
                class="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#BFE268] transition-transform duration-300 ease-out"
                :style="{ transform: isSignUp ? 'translateX(100%)' : 'translateX(0%)' }"
              ></div>
              <button
                type="button"
                @click="switchMode('login')"
                class="relative z-10 py-1.5 text-xs font-bold uppercase tracking-wider rounded-full transition-colors"
                :class="!isSignUp ? 'text-[#030407]' : 'text-[#93A0C0] hover:text-white'"
              >
                Log in
              </button>
              <button
                type="button"
                @click="switchMode('signup')"
                class="relative z-10 py-1.5 text-xs font-bold uppercase tracking-wider rounded-full transition-colors"
                :class="isSignUp ? 'text-[#030407]' : 'text-[#93A0C0] hover:text-white'"
              >
                Sign up
              </button>
            </div>

            <!-- Form Transition Area -->
            <transition
              mode="out-in"
              enter-active-class="transition duration-300 ease-out"
              enter-from-class="opacity-0 translate-x-3"
              enter-to-class="opacity-100 translate-x-0"
              leave-active-class="transition duration-200 ease-in"
              leave-from-class="opacity-100 translate-x-0"
              leave-to-class="opacity-0 -translate-x-3"
            >
              <!-- RESET PASSWORD VIEW -->
              <div v-if="forgotMode" key="reset" class="space-y-4">
                <div>
                  <h1 class="text-2xl font-grotesk font-bold text-white">Reset password</h1>
                  <p class="text-xs text-[#93A0C0] mt-1">Enter your registered email and choose a new password.</p>
                </div>

                <div v-if="errorMsg" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                  {{ errorMsg }}
                </div>

                <form @submit.prevent="submitReset" class="space-y-3.5">
                  <input
                    id="reset-email"
                    v-model="resetForm.email"
                    type="email"
                    required
                    placeholder="Email address"
                    class="w-full rounded-xl bg-[#030407] border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#6F7EA6] focus:outline-none focus:border-[#BFE268]"
                  />
                  <input
                    id="reset-password"
                    v-model="resetForm.newPassword"
                    type="password"
                    minlength="6"
                    required
                    placeholder="New password (min 6 chars)"
                    class="w-full rounded-xl bg-[#030407] border border-white/15 px-4 py-2.5 text-sm text-white placeholder-[#6F7EA6] focus:outline-none focus:border-[#BFE268]"
                  />
                  <div class="flex gap-2.5">
                    <button
                      type="button"
                      @click="forgotMode = false; clearAlerts()"
                      class="flex-1 py-2.5 rounded-xl border border-white/15 text-xs text-[#B8C7E8] hover:text-white"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      :disabled="submitting"
                      class="flex-1 py-2.5 rounded-xl bg-[#BFE268] hover:bg-[#CEE985] text-[#030407] text-xs font-bold uppercase"
                    >
                      {{ submitting ? 'Saving...' : 'Update' }}
                    </button>
                  </div>
                </form>
              </div>

              <!-- SIGN UP VIEW -->
              <div v-else-if="isSignUp" key="signup" class="space-y-4">
                <div>
                  <h1 class="text-2xl sm:text-3xl font-grotesk font-bold text-white">Create account</h1>
                  <p class="text-xs text-[#93A0C0] mt-1">Sign up with Google or email to save your briefs and projects.</p>
                </div>

                <!-- Google Sign Up / Login Button -->
                <button
                  type="button"
                  @click="continueWithGoogle"
                  class="w-full py-2.5 rounded-xl border border-white/20 bg-[#030407] hover:border-[#BFE268] text-xs font-semibold text-white flex items-center justify-center gap-2.5 transition-colors"
                >
                  <span class="w-5 h-5 rounded-full bg-white text-[#030407] font-bold text-[11px] flex items-center justify-center">G</span>
                  Register / Continue with Google
                </button>

                <!-- Optional Verified Google Token Box when Server Redirect Client ID is Unset -->
                <div
                  v-if="googleTokenPromptOpen"
                  class="p-3.5 rounded-xl bg-[#030407] border border-[#1558C9]/55 space-y-2.5 text-xs"
                >
                  <div class="text-[#93B8FF] font-medium">
                    Google OAuth Redirect is not configured on this server yet (`GOOGLE_CLIENT_ID` unset). Paste a verified Google OAuth access token to sign in / register with your Google profile:
                  </div>
                  <div class="flex gap-2">
                    <input
                      v-model="googleAccessToken"
                      type="text"
                      placeholder="ya29.a0..."
                      class="flex-1 rounded-lg bg-[#080C18] border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#BFE268]"
                    />
                    <button
                      type="button"
                      @click="submitGoogleToken"
                      :disabled="submitting"
                      class="px-3.5 py-1.5 rounded-lg bg-[#BFE268] text-[#030407] font-bold text-xs"
                    >
                      Verify
                    </button>
                  </div>
                </div>

                <div class="flex items-center gap-3 text-[11px] text-[#6F7EA6]">
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                  <span>or sign up with email</span>
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                </div>

                <div v-if="errorMsg" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                  {{ errorMsg }}
                </div>

                <form @submit.prevent="submitSignup" class="space-y-3">
                  <div class="relative">
                    <User class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-name"
                      name="fullName"
                      v-model="signupForm.fullName"
                      type="text"
                      required
                      autocomplete="name"
                      placeholder="Full name"
                      class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#6F7EA6] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>

                  <div class="relative">
                    <Mail class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-email"
                      name="email"
                      v-model="signupForm.email"
                      type="email"
                      required
                      autocomplete="email"
                      placeholder="Email address"
                      class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#6F7EA6] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>

                  <div class="relative">
                    <Lock class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-password"
                      name="password"
                      v-model="signupForm.password"
                      :type="showPassword ? 'text' : 'password'"
                      minlength="6"
                      required
                      autocomplete="new-password"
                      placeholder="Password (min 6 characters)"
                      class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-10 py-2.5 text-sm text-white placeholder-[#6F7EA6] focus:outline-none focus:border-[#BFE268]"
                    />
                    <button
                      type="button"
                      @click="showPassword = !showPassword"
                      class="p-1 text-[#7D8FB8] hover:text-white absolute right-3 top-1/2 -translate-y-1/2"
                      :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    >
                      <EyeOff v-if="showPassword" class="w-4 h-4" />
                      <Eye v-else class="w-4 h-4" />
                    </button>
                  </div>

                  <button
                    type="submit"
                    :disabled="submitting"
                    class="lime-btn w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {{ submitting ? 'Creating account...' : 'Create Account' }}
                    <ArrowRight class="w-4 h-4" />
                  </button>
                </form>
              </div>

              <!-- LOG IN VIEW -->
              <div v-else key="login" class="space-y-4">
                <div>
                  <h1 class="text-2xl sm:text-3xl font-grotesk font-bold text-white">Welcome back</h1>
                  <p class="text-xs text-[#93A0C0] mt-1">Sign in with Google or your BriefReady credentials.</p>
                </div>

                <!-- Google Sign In Button -->
                <button
                  type="button"
                  @click="continueWithGoogle"
                  class="w-full py-2.5 rounded-xl border border-white/20 bg-[#030407] hover:border-[#BFE268] text-xs font-semibold text-white flex items-center justify-center gap-2.5 transition-colors"
                >
                  <span class="w-5 h-5 rounded-full bg-white text-[#030407] font-bold text-[11px] flex items-center justify-center">G</span>
                  Continue with Google
                </button>

                <!-- Optional Verified Google Token Box when Server Redirect Client ID is Unset -->
                <div
                  v-if="googleTokenPromptOpen"
                  class="p-3.5 rounded-xl bg-[#030407] border border-[#1558C9]/55 space-y-2.5 text-xs"
                >
                  <div class="text-[#93B8FF] font-medium">
                    Google OAuth Redirect is not configured on this server yet (`GOOGLE_CLIENT_ID` unset). Paste a verified Google OAuth access token to sign in / register with your Google profile:
                  </div>
                  <div class="flex gap-2">
                    <input
                      v-model="googleAccessToken"
                      type="text"
                      placeholder="ya29.a0..."
                      class="flex-1 rounded-lg bg-[#080C18] border border-white/15 px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#BFE268]"
                    />
                    <button
                      type="button"
                      @click="submitGoogleToken"
                      :disabled="submitting"
                      class="px-3.5 py-1.5 rounded-lg bg-[#BFE268] text-[#030407] font-bold text-xs"
                    >
                      Verify
                    </button>
                  </div>
                </div>

                <div class="flex items-center gap-3 text-[11px] text-[#6F7EA6]">
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                  <span>or log in with email</span>
                  <span class="h-[1px] flex-1 bg-white/10"></span>
                </div>

                <div v-if="errorMsg" role="alert" class="p-3 rounded-xl bg-[#FF4D6D]/15 border border-[#FF4D6D]/45 text-xs text-[#FFB3C0]">
                  {{ errorMsg }}
                </div>
                <div v-if="infoMsg" class="p-3 rounded-xl bg-[#BFE268]/12 border border-[#BFE268]/45 text-xs text-[#DFEEB3]">
                  {{ infoMsg }}
                </div>

                <form @submit.prevent="submitLogin" class="space-y-3">
                  <div class="relative">
                    <Mail class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      name="email"
                      v-model="loginForm.email"
                      type="email"
                      required
                      autocomplete="email"
                      placeholder="Email address"
                      class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-4 py-2.5 text-sm text-white placeholder-[#6F7EA6] focus:outline-none focus:border-[#BFE268]"
                    />
                  </div>

                  <div class="relative">
                    <Lock class="w-4 h-4 text-[#7D8FB8] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      name="password"
                      v-model="loginForm.password"
                      :type="showPassword ? 'text' : 'password'"
                      required
                      autocomplete="current-password"
                      placeholder="Password"
                      class="w-full rounded-xl bg-[#030407] border border-white/15 pl-10 pr-10 py-2.5 text-sm text-white placeholder-[#6F7EA6] focus:outline-none focus:border-[#BFE268]"
                    />
                    <button
                      type="button"
                      @click="showPassword = !showPassword"
                      class="p-1 text-[#7D8FB8] hover:text-white absolute right-3 top-1/2 -translate-y-1/2"
                      :aria-label="showPassword ? 'Hide password' : 'Show password'"
                    >
                      <EyeOff v-if="showPassword" class="w-4 h-4" />
                      <Eye v-else class="w-4 h-4" />
                    </button>
                  </div>

                  <div class="flex items-center justify-between text-xs text-[#93A0C0]">
                    <label class="inline-flex items-center gap-2 cursor-pointer">
                      <input id="login-remember" v-model="loginForm.rememberMe" type="checkbox" class="accent-[#BFE268]" />
                      Remember me
                    </label>
                    <button type="button" @click="forgotMode = true; clearAlerts()" class="hover:text-[#BFE268]">
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    :disabled="submitting"
                    class="lime-btn w-full py-3 rounded-xl text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {{ submitting ? 'Signing in...' : 'Log In' }}
                    <ArrowRight class="w-4 h-4" />
                  </button>
                </form>
              </div>
            </transition>
          </div>

          <div class="text-[11px] text-[#7D8FB8] border-t border-white/10 pt-4 flex items-center justify-between">
            <span>Salted Scrypt + AES-256 Sessions</span>
            <button type="button" @click="switchMode(isSignUp ? 'login' : 'signup')" class="text-[#BFE268] hover:underline">
              {{ isSignUp ? 'Have an account? Log in' : 'New user? Create account' }}
            </button>
          </div>
        </div>

        <!-- RIGHT SIDE: Animatic Multi-Slide Visual Showcase -->
        <div class="lg:col-span-6 relative min-h-[380px] lg:min-h-[580px] bg-[#030407] overflow-hidden border-t lg:border-t-0 lg:border-l border-white/10">
          <!-- Animated Ken Burns Image Slides -->
          <!-- type="transition": the images have an infinite Ken Burns animation, so Vue must wait for the
               CSS transition only (otherwise it waits for an animationend that never fires and the
               fading-out slide stays invisible for ~12s). Both images are absolutely positioned, so
               they cross-fade. -->
          <transition
            type="transition"
            enter-active-class="transition-all duration-700 ease-out"
            enter-from-class="opacity-0 scale-105"
            enter-to-class="opacity-100 scale-100"
            leave-active-class="transition-all duration-500 ease-in"
            leave-from-class="opacity-100 scale-100"
            leave-to-class="opacity-0 scale-95"
          >
            <img
              :key="activeSlide.src"
              :src="activeSlide.src"
              :alt="activeSlide.title"
              class="absolute inset-0 w-full h-full object-cover kenburns-anim"
            />
          </transition>

          <!-- Atmospheric Gradient Scrim & Cobalt/Lime Accent Overlay -->
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030407] via-[#030407]/35 to-transparent"></div>
          <div class="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070B16]/50 via-transparent to-transparent"></div>

          <!-- Floating Animated Feature Card Overlay -->
          <div class="relative z-10 h-full flex flex-col justify-between p-7 sm:p-9">
            <div class="flex items-center justify-between gap-2">
              <span class="px-3 py-1 rounded-full bg-[#030407]/75 border border-[#BFE268]/40 backdrop-blur-md text-[10px] font-mono-code uppercase tracking-[0.18em] text-[#BFE268]">
                {{ activeSlide.tag }}
              </span>

              <div class="flex items-center gap-1.5">
                <button
                  v-for="(slide, idx) in slides"
                  :key="slide.src"
                  type="button"
                  @click="slideIdx = idx"
                  class="h-1.5 rounded-full transition-all"
                  :class="slideIdx === idx ? 'w-6 bg-[#BFE268]' : 'w-2 bg-white/30 hover:bg-white/60'"
                  :aria-label="`View showcase visual ${idx + 1}`"
                ></button>
              </div>
            </div>

            <div class="space-y-3">
              <transition
                mode="out-in"
                enter-active-class="transition duration-500 ease-out"
                enter-from-class="opacity-0 translate-y-2"
                enter-to-class="opacity-100 translate-y-0"
                leave-active-class="transition duration-300 ease-in"
                leave-from-class="opacity-100 translate-y-0"
                leave-to-class="opacity-0 -translate-y-2"
              >
                <div :key="activeSlide.title" class="p-5 rounded-2xl bg-[#030407]/75 border border-white/15 backdrop-blur-xl space-y-1.5">
                  <div class="text-base sm:text-lg font-grotesk font-bold text-white">
                    {{ activeSlide.title }}
                  </div>
                  <p class="text-xs text-[#B8C7E8] leading-relaxed">
                    {{ activeSlide.caption }}
                  </p>
                </div>
              </transition>
            </div>
          </div>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-vue-next';
import { useWorkspaceStore } from '@/stores/workspaceStore';

const props = defineProps({
  initialMode: { type: String, default: 'login' }
});

const emit = defineEmits(['close', 'guest', 'authenticated']);

const ws = useWorkspaceStore();

const isSignUp = ref(props.initialMode === 'signup');
const forgotMode = ref(false);
const showPassword = ref(false);
const submitting = ref(false);
const errorMsg = ref('');
const infoMsg = ref('');

const googleTokenPromptOpen = ref(false);
const googleAccessToken = ref('');

const slides = [
  {
    src: '/auth/briefready-prism.jpg',
    tag: 'Evidence Quote Guard',
    title: 'Clarify Every Client Request',
    caption: 'Turn ambiguous client messages into confirmed quotes, flagged risks, and clear deliverables before quoting.'
  },
  {
    src: '/auth/briefready-ribbons.jpg',
    tag: 'Unified Workspace',
    title: 'Briefs, Messages & 17 Apps',
    caption: 'Draft polite clarification messages, extract client replies cleanly, and sync deliverables across your workspace.'
  }
];

const slideIdx = ref(0);
const activeSlide = computed(() => slides[slideIdx.value]);
let slideTimer = null;

const loginForm = reactive({
  email: '',
  password: '',
  rememberMe: true
});

const signupForm = reactive({
  fullName: '',
  email: '',
  password: ''
});

const resetForm = reactive({
  email: '',
  newPassword: ''
});

watch(
  () => props.initialMode,
  (val) => {
    isSignUp.value = val === 'signup';
    forgotMode.value = false;
    clearAlerts();
  }
);

onMounted(() => {
  // Preload every slide so a slide never appears blank while its image downloads.
  slides.forEach((slide) => {
    const img = new Image();
    img.src = slide.src;
  });
  slideTimer = setInterval(() => {
    slideIdx.value = (slideIdx.value + 1) % slides.length;
  }, 5200);
});

onBeforeUnmount(() => {
  if (slideTimer) clearInterval(slideTimer);
});

function clearAlerts() {
  errorMsg.value = '';
  infoMsg.value = '';
}

function switchMode(mode) {
  isSignUp.value = mode === 'signup';
  forgotMode.value = false;
  googleTokenPromptOpen.value = false;
  clearAlerts();
  slideIdx.value = mode === 'signup' ? 1 : 0;
}

async function submitLogin() {
  clearAlerts();
  submitting.value = true;
  try {
    const user = await ws.signIn(loginForm);
    emit('authenticated', user);
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}

async function submitSignup() {
  clearAlerts();
  submitting.value = true;
  try {
    const user = await ws.signUp({
      fullName: signupForm.fullName,
      email: signupForm.email,
      password: signupForm.password,
      confirmPassword: signupForm.password,
      agreedTerms: true
    });
    emit('authenticated', user);
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}

async function submitReset() {
  clearAlerts();
  submitting.value = true;
  try {
    const data = await ws.resetPassword(resetForm);
    forgotMode.value = false;
    infoMsg.value = data.message || 'Password updated. Log in now.';
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}

async function continueWithGoogle() {
  clearAlerts();
  try {
    const res = await fetch('/api/oauth/google/url?purpose=auth');
    const data = await res.json();
    if (res.ok && data.url) {
      window.location.href = data.url;
      return;
    }
    googleTokenPromptOpen.value = !googleTokenPromptOpen.value;
  } catch {
    googleTokenPromptOpen.value = true;
  }
}

async function submitGoogleToken() {
  clearAlerts();
  if (!googleAccessToken.value.trim()) {
    errorMsg.value = 'Enter a Google OAuth Access Token or use Email & Password.';
    return;
  }
  submitting.value = true;
  try {
    const user = await ws.signInWithGoogleToken(googleAccessToken.value.trim());
    emit('authenticated', user);
  } catch (e) {
    errorMsg.value = e.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<style scoped>
@keyframes kenburnsDrift {
  0% {
    transform: scale(1) translate3d(0, 0, 0);
  }
  50% {
    transform: scale(1.08) translate3d(-1.5%, -1.5%, 0);
  }
  100% {
    transform: scale(1.02) translate3d(1%, 0.5%, 0);
  }
}

.kenburns-anim {
  animation: kenburnsDrift 12s ease-in-out infinite alternate;
}
</style>
