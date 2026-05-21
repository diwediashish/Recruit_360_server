/**
 * Modular service to generate tailored candidate assessments based on core/primary skills.
 */

const skillCategoryMap = {
  frontend: ['react', 'vue', 'angular', 'javascript', 'typescript', 'html', 'css', 'tailwind', 'sass', 'next.js', 'jquery'],
  backend: ['node', 'express', 'python', 'django', 'flask', 'java', 'spring', 'c#', 'dotnet', 'php', 'laravel', 'ruby', 'rails', 'go', 'golang'],
  database: ['sql', 'mysql', 'postgresql', 'sqlite', 'mongodb', 'mongoose', 'redis', 'cassandra', 'oracle', 'mariadb'],
  devops: ['git', 'github', 'docker', 'kubernetes', 'jenkins', 'aws', 'azure', 'gcp', 'terraform', 'ansible', 'ci/cd']
};

/**
 * Dynamically generates a tailored list of assessments.
 * 
 * @param {Array<string>} skills - All candidate skills parsed from resume.
 * @param {Array<string>} primarySkills - Identified core/primary technical skills.
 * @returns {Array<Object>} Generated skill assessments array (max 4).
 */
exports.generateAssessments = (skills = [], primarySkills = []) => {
  const generated = [];

  // Determine target skills: Prioritize primary technical skills, fallback to standard skills, with sensible defaults
  let targetSkills = [];
  if (Array.isArray(primarySkills) && primarySkills.length > 0) {
    targetSkills = primarySkills;
  } else if (Array.isArray(skills) && skills.length > 0) {
    // If no primarySkills, pick up to the first 4 elements from skills
    targetSkills = skills.slice(0, 4);
  }

  // Final fallback to keep the experience completely functional if everything is empty
  if (targetSkills.length === 0) {
    targetSkills = ['React.js', 'Node.js', 'JavaScript', 'SQL'];
  }

  // To prevent cluttering and ensure visual excellence, cap at max 4 core technical skills
  const cleanTargetSkills = [...new Set(targetSkills)].slice(0, 4);

  cleanTargetSkills.forEach((skill, idx) => {
    // Handle either string or object in skill array
    const isObject = typeof skill === 'object' && skill !== null;
    const skillName = isObject ? (skill.name || skill.skill || '') : skill;
    if (!skillName) return;

    const lowerSkill = skillName.toLowerCase();
    let category = 'Other';
    let iconName = 'Code';

    if (skillCategoryMap.frontend.some(s => lowerSkill.includes(s))) {
      category = 'Frontend';
      iconName = 'Code';
    } else if (skillCategoryMap.backend.some(s => lowerSkill.includes(s))) {
      category = 'Backend';
      iconName = 'Database';
    } else if (skillCategoryMap.database.some(s => lowerSkill.includes(s))) {
      category = 'Database';
      iconName = 'Server';
    } else if (skillCategoryMap.devops.some(s => lowerSkill.includes(s))) {
      category = 'DevOps';
      iconName = 'Terminal';
    }

    generated.push({
      id: `assess-${idx + 1}-${lowerSkill.replace(/[^a-z0-9]/g, '')}`,
      title: `${skillName} Certification Exam`,
      category: category,
      level: idx % 3 === 0 ? 'Expert' : idx % 3 === 1 ? 'Intermediate' : 'Beginner',
      questions: 20,
      duration: '30 mins',
      icon: iconName,
      tags: [skillName, category],
      status: 'Start', // Can be 'Start', 'Passed', 'Failed'
      company: 'Recruit 360 Certified',
      popularity: 80 + Math.floor(Math.random() * 20),
      description: `Verify your professional command of ${skillName} including syntax, paradigms, performance, and best practices.`,
      completion: 60 + Math.floor(Math.random() * 35),
      score: null,
      timeSpent: null,
      correctAnswers: null
    });
  });

  return generated;
};
