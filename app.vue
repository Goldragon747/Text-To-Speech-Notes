<template>
    <div class="min-h-screen bg-ink text-sand">
        <div class="pointer-events-none fixed inset-0 overflow-hidden">
            <div
                class="absolute left-[-10rem] top-[-8rem] h-72 w-72 rounded-full bg-coral/20 blur-3xl"
            />
            <div
                class="absolute right-[-8rem] top-24 h-80 w-80 rounded-full bg-gold/15 blur-3xl"
            />
            <div
                class="absolute bottom-[-6rem] left-1/3 h-72 w-72 rounded-full bg-teal/20 blur-3xl"
            />
            <div class="absolute inset-0 bg-grid-mask opacity-40" />
        </div>

        <NuxtLayout>
            <NuxtPage />
        </NuxtLayout>
    </div>
</template>
