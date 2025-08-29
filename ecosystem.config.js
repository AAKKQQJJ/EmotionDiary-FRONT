/* =============== PM2 생태계 설정 =============== */

module.exports = {
  apps: [
    {
      name: 'emotion-diary-web',
      script: 'web-server.js',
      instances: 'max',  // CPU 코어 수만큼 인스턴스 생성
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
        WAS_HOST: 'localhost',
        WAS_PORT: 8080
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 80,
        WAS_HOST: '10.0.1.100',  // 실제 WAS Private IP로 변경
        WAS_PORT: 8080
      },
      // 로그 설정
      log_file: './logs/combined.log',
      out_file: './logs/out.log',
      error_file: './logs/error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      
      // 재시작 설정
      watch: false,  // 프로덕션에서는 false
      max_memory_restart: '1G',
      autorestart: true,
      
      // 클러스터 설정
      listen_timeout: 5000,
      kill_timeout: 5000,
      
      // 환경별 인스턴스 수
      instances_production: 'max',
      instances_development: 1
    }
  ],

  deploy: {
    production: {
      user: 'ubuntu',  // 서버 사용자명
      host: '실제_웹서버_IP',  // 웹서버 Public IP로 변경
      ref: 'origin/main',
      repo: 'git@github.com:username/emotion-diary.git',  // 실제 Git 저장소로 변경
      path: '/var/www/emotion-diary',
      'pre-deploy-local': '',
      'post-deploy': 'npm install && pm2 reload ecosystem.config.js --env production',
      'pre-setup': ''
    }
  }
};
