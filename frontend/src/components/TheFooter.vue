<template>
  <footer>
    <div class="container">
      <router-link class="logo-font" :to="{ name: 'home', params: {} }">
        conduit
      </router-link>
      <span class="attribution">
        An interactive learning project from
        <a rel="noopener noreferrer" target="blank" href="https://thinkster.io"
          >Thinkster</a
        >. Code &amp; design licensed under MIT.
      </span>
      <span class="attribution" style="margin-left: 1rem; opacity: 0.7">
        build {{ buildSha }}
      </span>
    </div>
  </footer>
</template>

<script setup>
defineOptions({ name: "RwvFooter" });

// The deploy workflow passes the commit SHA as a Docker build arg, so the
// footer shows which version is live.
const buildSha = (import.meta.env.VITE_BUILD_SHA || "local").slice(0, 7);
</script>
