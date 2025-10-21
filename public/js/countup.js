window.addEventListener('load', function () {
  if (typeof CountUp === 'undefined') {
    console.error("❌ CountUp is still not defined");
    return;
  }

  // ✅ CountUp usage
  const options = { duration: 2 };

  const loanCounter = new CountUp('loanCounter', 700, { ...options, prefix: "₹", suffix: "Cr+" });
  const memberCounter = new CountUp('memberCounter', 50000, { ...options, suffix: "+", separator: "," });
  const branchCounter = new CountUp('branchCounter', 111, options);
  const sinceCounter = new CountUp('sinceCounter', 2019, options);

  const statsSection = document.querySelector('.bg-dark');
  let started = false;

  window.addEventListener('scroll', function () {
    if (!statsSection || started) return;

    const sectionTop = statsSection.getBoundingClientRect().top;
    const windowHeight = window.innerHeight;

    if (sectionTop < windowHeight - 100) {
      loanCounter.start();
      memberCounter.start();
      branchCounter.start();
      sinceCounter.start();
      started = true;
    }
  });
});
