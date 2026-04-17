import React from 'react';

function Stats({ nodes, edges }) {
  const userCount = nodes.filter(n => n.type === 'user').length;
  const skillCount = nodes.filter(n => n.type === 'skill').length;
  const ratingCount = edges.filter(e => e.type === 'RATED').length;
  const skillEdgesCount = edges.filter(e => e.type === 'HAS_SKILL').length;
  
  // Calculate overall ratings for each user
  const userRatings = {};
  edges.forEach(edge => {
    if (edge.type === 'RATED' && edge.target) {
      if (!userRatings[edge.target]) {
        userRatings[edge.target] = { total: 0, count: 0, name: '' };
      }
      userRatings[edge.target].total += edge.score;
      userRatings[edge.target].count += 1;
    }
  });
  
  // Get user names
  nodes.forEach(node => {
    if (node.type === 'user' && userRatings[node.id]) {
      userRatings[node.id].name = node.name;
    }
  });
  
  // Sort users by rating
  const topUsers = Object.values(userRatings)
    .filter(u => u.count > 0)
    .map(u => ({
      name: u.name,
      avgRating: (u.total / u.count).toFixed(1),
      count: u.count
    }))
    .sort((a, b) => b.avgRating - a.avgRating);

  return (
    <div className="card info">
      <h3>📊 Graph Statistics</h3>
      <p>👥 Users: {userCount}</p>
      <p>⚡ Skills: {skillCount}</p>
      <p>🔗 Skill Relationships: {skillEdgesCount}</p>
      <p>⭐ Total Ratings: {ratingCount}</p>
      <p>🔷 Total Nodes: {nodes.length}</p>
      <p>🔸 Total Edges: {edges.length}</p>
      
      {topUsers.length > 0 && (
        <div className="top-users">
          <h4>🏆 Top Rated Users</h4>
          {topUsers.map((user, idx) => (
            <p key={idx} className="top-user">
              {idx + 1}. {user.name} — ⭐ {user.avgRating} ({user.count} ratings)
            </p>
          ))}
        </div>
      )}
      
      <div className="legend">
        <p className="legend-title">Legend:</p>
        <p><span style={{color: '#4a90e2', fontSize: '18px'}}>●</span> Users (⭐ = avg rating)</p>
        <p><span style={{color: '#f5a623', fontSize: '18px'}}>●</span> Skills</p>
        <p><span style={{color: '#4ecdc4'}}>━━</span> HAS_SKILL</p>
        <p><span style={{color: '#ff6b6b'}}>┅┅</span> RATED (⭐ score on line)</p>
      </div>
    </div>
  );
}

export default Stats;