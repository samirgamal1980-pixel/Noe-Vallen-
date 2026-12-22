<script>
	let { data } = $props();
</script>

<div class="wrap empty" style="min-height:50vh;align-content:center">
	<h1 class="d1">{data.ok ? 'You are unsubscribed.' : 'This link has expired.'}</h1>
	<p class="lede measure">{data.ok ? 'We will not send you any more letters. You can sign up again at any time.' : 'If you still receive letters, reply to one and we will take you off the list.'}</p>
	<p><a class="link cta" href="/">Back to the home page</a></p>
</div>
