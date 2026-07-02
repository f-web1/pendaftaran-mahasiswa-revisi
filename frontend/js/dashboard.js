// Dashboard JavaScript

document.addEventListener('DOMContentLoaded', () => {
    // Sidebar toggle
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebar = document.getElementById('sidebar');

    if (sidebarToggle && sidebar) {
        sidebarToggle.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });

        // Close sidebar when clicking outside on mobile
        document.addEventListener('click', (e) => {
            if (window.innerWidth <= 768) {
                if (!sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
                    sidebar.classList.remove('open');
                }
            }
        });
    }

    // Notification panel toggle
    const notifBtn = document.getElementById('notifBtn');
    const notifPanel = document.getElementById('notifPanel');

    if (notifBtn && notifPanel) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            notifPanel.classList.toggle('open');
        });

        document.addEventListener('click', (e) => {
            if (!notifPanel.contains(e.target) && !notifBtn.contains(e.target)) {
                notifPanel.classList.remove('open');
            }
        });
    }

    // KRS Tab switching
    const krsTabs = document.querySelectorAll('.krs-tab');
    krsTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            krsTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
        });
    });

    // Course selection
    const courseCards = document.querySelectorAll('.course-card');
    let selectedSKS = 0;
    const sksDisplay = document.getElementById('selectedSKS');

    courseCards.forEach(card => {
        card.addEventListener('click', () => {
            const sks = parseInt(card.dataset.sks || 3);
            if (card.classList.contains('selected')) {
                card.classList.remove('selected');
                selectedSKS -= sks;
            } else {
                card.classList.add('selected');
                selectedSKS += sks;
            }
            if (sksDisplay) {
                sksDisplay.textContent = selectedSKS;
            }
        });
    });

    // Upload areas fallback untuk halaman statis. Jika API aktif, upload ditangani oleh js/app-data.js.
    if (!window.apiFetch) {
        const uploadAreas = document.querySelectorAll('.upload-area');
        uploadAreas.forEach(area => {
            area.addEventListener('click', () => {
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = '.pdf,.jpg,.jpeg,.png';
                input.addEventListener('change', (e) => {
                    if (e.target.files.length > 0) {
                        const fileName = e.target.files[0].name;
                        area.classList.add('uploaded');
                        area.querySelector('h4').textContent = fileName;
                        area.querySelector('p').textContent = 'File berhasil diunggah';
                        area.querySelector('.upload-icon i').className = 'fas fa-check-circle';
                        area.querySelector('.upload-icon').style.background = 'var(--success-100)';
                        area.querySelector('.upload-icon').style.color = 'var(--success-600)';
                    }
                });
                input.click();
            });
        });
    }

    // Animate stat cards on load
    const statCards = document.querySelectorAll('.stat-card');
    statCards.forEach((card, i) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(20px)';
        setTimeout(() => {
            card.style.transition = 'all 0.5s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 100 + i * 100);
    });

    // Active sidebar link
    const currentPage = window.location.pathname.split('/').pop();
    const sidebarLinks = document.querySelectorAll('.sidebar-link');
    sidebarLinks.forEach(link => {
        link.classList.remove('active');
        const href = link.getAttribute('href');
        if (href && href.includes(currentPage)) {
            link.classList.add('active');
        }
    });
});
