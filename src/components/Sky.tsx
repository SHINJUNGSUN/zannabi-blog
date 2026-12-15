import styles from './Sky.module.css';

export default function Sky() {
	return (
		<div className={styles.sky} aria-hidden="true">
			<div className={`${styles.layer} ${styles.dawn}`} />
			<div className={`${styles.layer} ${styles.day}`} />
			<div className={`${styles.layer} ${styles.sunset}`} />
			<div className={`${styles.layer} ${styles.night}`} />
		</div>
	);
}
