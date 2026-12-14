export const districts=[
 ["ariyalur","அரியலூர்"],["chengalpattu","செங்கல்பட்டு"],["chennai","சென்னை"],["coimbatore","கோயம்புத்தூர்"],
 ["cuddalore","கடலூர்"],["dharmapuri","தர்மபுரி"],["dindigul","திண்டுக்கல்"],["erode","ஈரோடு"],["kallakurichi","கள்ளக்குறிச்சி"],
 ["kanchipuram","காஞ்சிபுரம்"],["kanyakumari","கன்னியாகுமரி"],["karur","கரூர்"],["krishnagiri","கிருஷ்ணகிரி"],
 ["madurai","மதுரை"],["mayiladuthurai","மயிலாடுதுறை"],["nagapattinam","நாகப்பட்டினம்"],["namakkal","நாமக்கல்"],
 ["nilgiris","நீலகிரி"],["perambalur","பெரம்பலூர்"],["pudukkottai","புதுக்கோட்டை"],["ramanathapuram","ராமநாதபுரம்"],
 ["ranipet","ராணிப்பேட்டை"],["salem","சேலம்"],["sivaganga","சிவகங்கை"],["tenkasi","தென்காசி"],
 ["thanjavur","தஞ்சாவூர்"],["theni","தேனி"],["thoothukudi","தூத்துக்குடி"],["tiruchirappalli","திருச்சிராப்பள்ளி"],
 ["tirunelveli","திருநெல்வேலி"],["tirupathur","திருப்பத்தூர்"],["tiruppur","திருப்பூர்"],["tiruvallur","திருவள்ளூர்"],
 ["tiruvannamalai","திருவண்ணாமலை"],["tiruvarur","திருவாரூர்"],["vellore","வேலூர்"],["viluppuram","விழுப்புரம்"],
 ["virudhunagar","விருதுநகர்"]
] as const;
export const districtIds=new Set<string>(districts.map(([id])=>id));
export const districtName=new Map<string,string>(districts as unknown as [string,string][]);
