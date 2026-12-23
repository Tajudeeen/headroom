const options = {
 pays:['Do you pay contractors in USDC?', {yes:'Yes',no:'No','prefer-not':'Prefer not to say'}],
 rating:['How useful was this check?', {1:'1 · Not useful',2:'2',3:'3',4:'4',5:'5 · Very useful'}],
 friction:['What was hardest?', {none:'Nothing was difficult',bills:'Understanding the bills',reserve:'Understanding the reserve',limit:'Why the limit changed',review:'Confirming the deposit',trust:'Trusting the result',other:'Something else'}],
 again:['Would you use this for your next payment cycle?', {yes:'Yes',maybe:'Maybe',no:'No'}],
}

export function feedbackFields(stage,seconds,overLimit){
 const fields=Object.entries(options).map(([key,[title,answers]])=>
  '<label>'+title+'<select required name="'+key+'"><option value="">Choose one</option>'+
  Object.entries(answers).map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')+'</select></label>'
 ).join('')
 const names={start:'Before review',review:'Reviewing the deposit',changed:'After the extra bill',complete:'Deposit completed'}
 return '<div class="feedback">'+fields+
  '<label class="consent"><input type="checkbox" name="metrics"> Include time ('+seconds+'s) and over-limit attempts ('+overLimit+')</label>'+
  '<p>Send your answers and where you stopped ('+names[stage]+') to the Headroom team. Responses expire after 30 days. No wallet details or contact information are requested.</p></div>'
}

export async function sendFeedback(form,snapshot){
 const {pays,rating,friction,again}=form
 const reply={pays,rating,friction,again,stage:snapshot.stage}
 if(form.metrics){reply.seconds=snapshot.seconds;reply.overLimit=snapshot.overLimit}
 try{
  const response=await fetch('https://headroom-feedback.tajudeenowoeteniyan.workers.dev/v1/feedback',{
   method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',
   body:JSON.stringify(reply),signal:AbortSignal.timeout(12000)
  })
  if(response.status===201)return
 }catch{}
 throw Error('Could not confirm delivery. Your answers are still here. Check your connection and try again.')
}
